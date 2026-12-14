/**
 * The item builder: plan one armour or jewellery piece, line by line, against the character's own sheet.
 *
 * Opens on the equipped item. Two ways to fill it:
 *   - **Next step**: the equipped item with one or two lines changed (the changes worth making first);
 *   - **Best**: every line chosen fresh (top tier of the best choice for each line).
 * The player can then change the base and any line by hand; nothing here is scored, only ordered.
 *
 * Ordering of the candidates for a line (never a score, and never a claim about what is "good"):
 *   1. with `fillResistances`, lines that close a resistance the draft still leaves under cap, most points first;
 *   2. the line's preferred category, set by the defence/offence share: of a kind's lines, the first
 *      `round(lines x defence%)` prefer defence stats, the rest offence;
 *   3. the other of defence and offence, then everything else (mana, attributes, flask lines);
 *   4. higher required item level first, then name.
 * A stat's category is read from its stat id (`statCategory`); a hybrid line takes its first stat's category.
 *
 * Rules respected, none of them tuned: prefix and suffix capacity of the item (`affixCapacityOf`), one affix per
 * group, an affix only where its spawn rules allow it on the base, and a corrupted item is never edited: the builder
 * then plans a replacement and says so. Lines counted at the BOTTOM of their range (as the workbench does), so a plan
 * that caps here caps in game. A choice that leaves a resistance under cap is allowed and reported with the amount.
 */

import { knownResistances, type DefenseSummary } from '../defense/index.js'
import { buildTradeQueries, buildTradeUrl, type StatRequirement, type TradeStatMap } from '../trade/query.js'
import { affixCapacityOf, OCCUPIES_AFFIX_SLOT, RESIST_STAT, type ItemAnalysis } from './analyze.js'
import { implicitResistances, type BaseCatalog, type BaseRaw } from './bases.js'
import type { AffixKind, LadderEntry, ModTiers } from './tiers.js'
import { draftResistances, floorStats } from './workbench.js'
import { MAX_AFFIXES_PER_KIND } from './validate.js'
import type { EquippedItem } from '../model/slots.js'

// ---------------------------------------------------------------------------
// Slots

export interface BuilderSlot {
  slotId: number
  label: string
  /** The slot name PoB writes in the item set. */
  pobSlot: 'Helmet' | 'Body Armour' | 'Gloves' | 'Boots' | 'Belt' | 'Amulet' | 'Ring 1' | 'Ring 2'
}

/** The slots the builder edits: armour and jewellery. No weapons, no off hand. */
export const BUILDER_SLOTS: readonly BuilderSlot[] = Object.freeze([
  { slotId: 1, label: 'Helmet', pobSlot: 'Helmet' },
  { slotId: 3, label: 'Body Armour', pobSlot: 'Body Armour' },
  { slotId: 2, label: 'Gloves', pobSlot: 'Gloves' },
  { slotId: 5, label: 'Boots', pobSlot: 'Boots' },
  { slotId: 11, label: 'Belt', pobSlot: 'Belt' },
  { slotId: 4, label: 'Amulet', pobSlot: 'Amulet' },
  { slotId: 8, label: 'Ring 1', pobSlot: 'Ring 1' },
  { slotId: 9, label: 'Ring 2', pobSlot: 'Ring 2' },
])

export const builderSlot = (slotId: number): BuilderSlot | null => BUILDER_SLOTS.find((s) => s.slotId === slotId) ?? null

// ---------------------------------------------------------------------------
// Categories

export type StatCategory = 'defence' | 'offence' | 'other'

const DEFENCE_STAT = /resistance|resist_all|maximum_life|maximum_energy_shield|energy_shield|evasion|armour|physical_damage_reduction|stun_threshold|life_regeneration|damage_taken_goes|block|deflect/
const OFFENCE_STAT = /added_.*damage|(^|_)damage_\+%|critical|crit|attack_speed|cast_speed|accuracy_rating|skill_gem_level|penetrat|projectile|area_of_effect|thorns/

/** Defence or offence, by the line's first stat id. Used for ordering only. */
export function statCategory(statIds: readonly string[]): StatCategory {
  const first = statIds[0]
  if (!first) return 'other'
  if (DEFENCE_STAT.test(first)) return 'defence'
  if (OFFENCE_STAT.test(first)) return 'offence'
  return 'other'
}

/** Defence share in percent; offence is the rest. */
export const DEFENCE_STEPS = [0, 25, 50, 75, 100] as const
export type DefenceShare = (typeof DEFENCE_STEPS)[number]
export const DEFAULT_DEFENCE_SHARE: DefenceShare = 50

export type BuilderMode = 'next' | 'best'

// ---------------------------------------------------------------------------
// Context and state

export interface BuilderContext {
  slotId: number
  /** The equipped item as analysed. Null when the slot is empty. */
  equipped: ItemAnalysis | null
  /** The equipped item itself, for its affix capacity (`local_maximum_prefixes_allowed`). */
  equippedRaw?: EquippedItem | null
  tiers: ModTiers
  catalog: BaseCatalog | null
  defense: DefenseSummary
  /** The character's attributes, when the code supplies them: used to flag a base it cannot wear. */
  attributes?: Partial<Record<'str' | 'dex' | 'int', number>>
}

/** What the player has chosen. Small and plain so it can be kept on the device. */
export interface BuilderState {
  base: string
  mode: BuilderMode
  /** Defence share in percent (0-100, steps of 25). */
  defence: DefenceShare
  fillResistances: boolean
  /** Mod id per editable line, prefixes first then suffixes; null is an open line. */
  lines: (string | null)[]
}

/** A line the builder cannot edit: on the equipped item but not a craftable affix it knows. Kept as is. */
export interface LockedLine {
  kind: AffixKind | null
  text: string
  stats: Record<string, number>
}

const KIND_ORDER: AffixKind[] = ['prefix', 'suffix']

export interface Capacity {
  prefix: number
  suffix: number
}

function capacityOf(ctx: BuilderContext): Capacity {
  const raw = ctx.equippedRaw
  if (raw) {
    // The plan is for a rare, whatever the equipped item's rarity: a magic item's two slots are not the goal.
    const c = affixCapacityOf({ ...raw, rarity: 'Rare' })
    if (c) return c
  }
  return { prefix: MAX_AFFIXES_PER_KIND, suffix: MAX_AFFIXES_PER_KIND }
}

/** The lines the equipped item has that the builder cannot represent, kept in every plan unless it plans a replacement. */
export function lockedLines(ctx: BuilderContext): LockedLine[] {
  const item = ctx.equipped
  if (!item || item.corrupted || item.rarity === 'Unique') return []
  const out: LockedLine[] = []
  for (const m of item.mods) {
    if (!OCCUPIES_AFFIX_SLOT.has(m.source)) continue
    if (m.id !== null && m.tier !== null && m.kind) continue
    const stats: Record<string, number> = {}
    for (const r of m.rolled) stats[r.id] = (stats[r.id] ?? 0) + r.value
    out.push({ kind: m.kind, text: m.text, stats })
  }
  return out
}

export interface Layout {
  prefix: number
  suffix: number
  kinds: AffixKind[]
}

/** How many editable lines of each kind there are: capacity less the locked lines. */
export function layoutOf(ctx: BuilderContext): Layout {
  const cap = capacityOf(ctx)
  const locked = lockedLines(ctx)
  const taken = (k: AffixKind) => locked.filter((l) => l.kind === k).length
  const prefix = Math.max(0, cap.prefix - taken('prefix'))
  const suffix = Math.max(0, cap.suffix - taken('suffix'))
  return { prefix, suffix, kinds: [...Array<AffixKind>(prefix).fill('prefix'), ...Array<AffixKind>(suffix).fill('suffix')] }
}

/** Why a plan is a replacement rather than an edit of the equipped item, or null when it edits it. */
export function replacementReason(ctx: BuilderContext): string | null {
  const item = ctx.equipped
  if (!item) return 'Nothing is equipped in this slot, so this plans a new item.'
  if (item.corrupted) return `${item.name || item.baseType} is corrupted, so it can't be changed in game. This plans a replacement.`
  if (item.rarity === 'Unique') return `${item.name || item.baseType} is a unique, which the builder doesn't edit. This plans a rare of the same type.`
  return null
}

/** Whether the builder can open on this slot at all, and why not. */
export function builderBlock(ctx: BuilderContext): string | null {
  if (!builderSlot(ctx.slotId)) return 'The item builder covers armour and jewellery, not weapons.'
  if (!ctx.catalog) return 'The item base data is not loaded.'
  const base = ctx.equipped?.baseType
  if (base && !ctx.tiers.tagsForBase(base)) return `"${base}" isn't in the base data, so its mods can't be listed.`
  return null
}

// ---------------------------------------------------------------------------
// Bases

export interface BaseChoice {
  name: string
  current: boolean
  subType: string | null
  req: Record<string, number>
  armour: Record<string, number> | null
  implicit: string[]
  /** Attributes the base asks for beyond what the character has; empty when unknown or met. */
  unmetAttributes: { attribute: string; need: number; have: number }[]
}

const ATTR_KEYS = [
  ['str', 'strength'],
  ['dex', 'dexterity'],
  ['int', 'intelligence'],
] as const

/**
 * The top 3 obtainable bases of the same type and defence type as `current`, highest level requirement first, with
 * `current` always listed (first) when it is in the data. Jewellery and belts have no defence type, so "the same type".
 */
export function baseChoices(ctx: BuilderContext, current: string): BaseChoice[] {
  const catalog = ctx.catalog
  const own = catalog?.get(current)
  if (!catalog || !own) return []
  const describe = (name: string, base: BaseRaw): BaseChoice => {
    const unmet: BaseChoice['unmetAttributes'] = []
    if (ctx.attributes) {
      for (const [key, attribute] of ATTR_KEYS) {
        const need = base.req[key]
        const have = ctx.attributes[key]
        if (need !== undefined && have !== undefined && need > have) unmet.push({ attribute, need, have })
      }
    }
    return { name, current: name === current, subType: base.subType, req: base.req, armour: base.armour, implicit: base.implicit, unmetAttributes: unmet }
  }
  const same = catalog
    .sameSlot(current)
    .filter((b) => b.base.subType === own.subType && b.name !== current && ctx.tiers.tagsForBase(b.name))
    .sort((a, b) => (b.base.req.level ?? 0) - (a.base.req.level ?? 0) || a.name.localeCompare(b.name))
  // One per implicit, so three rings are not three copies of one line at different levels.
  const seen = new Set<string>([own.implicit.join('|')])
  const top: { name: string; base: BaseRaw }[] = []
  for (const b of same) {
    const key = b.base.implicit.join('|')
    if (seen.has(key) && own.type !== 'Helmet' && own.type !== 'Body Armour' && own.type !== 'Gloves' && own.type !== 'Boots') continue
    seen.add(key)
    top.push(b)
    if (top.length === 3) break
  }
  return [describe(current, own), ...top.map((b) => describe(b.name, b.base))]
}

// ---------------------------------------------------------------------------
// Lines

interface Gaps {
  fire: number
  cold: number
  lightning: number
  chaos: number
}
const ELEMENTS = ['fire', 'cold', 'lightning'] as const
const TYPES = ['fire', 'cold', 'lightning', 'chaos'] as const
const ALL_ELEMENTAL = 'base_resist_all_elements_%'

/** Resist points a stat set grants per type, at the floor roll. */
function resistGrants(stats: Record<string, number>): Gaps {
  const out: Gaps = { fire: 0, cold: 0, lightning: 0, chaos: 0 }
  for (const t of TYPES) out[t] = stats[RESIST_STAT[t]!] ?? 0
  for (const t of ELEMENTS) out[t] += stats[ALL_ELEMENTAL] ?? 0
  return out
}

function closes(stats: Record<string, number>, gaps: Gaps): number {
  const g = resistGrants(stats)
  return TYPES.reduce((n, t) => n + Math.min(Math.max(0, gaps[t]), Math.max(0, g[t])), 0)
}

export interface TierOption {
  modId: string
  tier: number
  ilvl: number
  text: string | null
  /** False when the item level the plan is made at is below `ilvl`. */
  reachable: boolean
}

export interface GroupChoice {
  group: string
  /** The tier this choice selects: the best reachable one. */
  modId: string
  tier: number
  ilvl: number
  text: string | null
  category: StatCategory
  /** Resistance points this choice closes against what the plan still leaves under cap. */
  closes: number
}

export interface LineView {
  index: number
  kind: AffixKind
  modId: string | null
  group: string | null
  tier: number | null
  /** Length of the ladder on this base. */
  tiers: number | null
  ilvl: number | null
  text: string | null
  /** Top 3 choices for the line, with the selected one added when it is not among them. */
  choices: GroupChoice[]
  /** Every tier of the selected group on this base. */
  tierOptions: TierOption[]
  /** True when this line differs from the equipped item's. */
  changed: boolean
}

interface Planner {
  ctx: BuilderContext
  tags: string[]
  /** Item level the plan is made at; null means no limit (tiers above it are not offered as choices). */
  cap: number | null
}

function plannerFor(ctx: BuilderContext, base: string, mode: BuilderMode): Planner | null {
  const tags = ctx.tiers.tagsForBase(base)
  if (!tags) return null
  // Next step is what can be done to this item: bounded by its own item level when known. Best is not.
  const cap = mode === 'next' && ctx.equipped && !replacementReason(ctx) ? ctx.equipped.itemLevel : null
  return { ctx, tags, cap }
}

const sortChoices = (a: GroupChoice, b: GroupChoice, want: StatCategory, fill: boolean) => {
  if (fill && a.closes !== b.closes) return b.closes - a.closes
  const rank = (c: StatCategory) => (c === want ? 0 : c === 'other' ? 2 : 1)
  return rank(a.category) - rank(b.category) || b.ilvl - a.ilvl || a.group.localeCompare(b.group)
}

function entryChoice(tiers: ModTiers, e: LadderEntry, gaps: Gaps): GroupChoice {
  const stats = floorStats(tiers, e.id)
  return {
    group: tiers.raw(e.id)!.g,
    modId: e.id,
    tier: e.tier,
    ilvl: e.ilvl,
    text: e.text,
    category: statCategory(e.stats.map((s) => s.id)),
    closes: closes(stats, gaps),
  }
}

/** Preferred category for line `index` of its kind: the first `round(n x defence%)` prefer defence. */
function wantedCategory(layout: Layout, index: number, share: DefenceShare): StatCategory {
  const kind = layout.kinds[index]!
  const start = kind === 'prefix' ? 0 : layout.prefix
  const n = kind === 'prefix' ? layout.prefix : layout.suffix
  return index - start < Math.round((n * share) / 100) ? 'defence' : 'offence'
}

/** Candidates for one line, ranked, excluding groups already taken by other lines. */
function candidates(p: Planner, kind: AffixKind, usedGroups: Set<string>, gaps: Gaps, want: StatCategory, fill: boolean): GroupChoice[] {
  const entries = p.ctx.tiers.available(kind, p.tags, p.cap !== null ? { maxIlvl: p.cap } : {})
  return entries
    .map((e) => entryChoice(p.ctx.tiers, e, gaps))
    .filter((c) => !usedGroups.has(c.group))
    .sort((a, b) => sortChoices(a, b, want, fill))
}

/** Resistance points still under cap, with `removed` (stats the plan takes away) put back first. */
function currentGaps(defense: DefenseSummary, removed: Record<string, number>): Gaps {
  const out: Gaps = { fire: 0, cold: 0, lightning: 0, chaos: 0 }
  const rem = resistGrants(removed)
  for (const r of knownResistances(defense)) {
    const type = r.type as keyof Gaps
    // Uncapped total less what is taken away, against the cap.
    out[type] = Math.max(0, r.max - (r.value + r.overCap - (rem[type] ?? 0)))
  }
  return out
}

function addStats(into: Record<string, number>, from: Record<string, number>, sign: 1 | -1 = 1) {
  for (const [k, v] of Object.entries(from)) into[k] = (into[k] ?? 0) + sign * v
}

/** The equipped item's editable lines, in line order. Fewer than the layout when it has open slots. */
function equippedLines(ctx: BuilderContext, layout: Layout): (string | null)[] {
  const out: (string | null)[] = Array(layout.kinds.length).fill(null)
  if (replacementReason(ctx) !== null && !ctx.equipped?.corrupted) return out
  const item = ctx.equipped
  if (!item) return out
  const next: Record<AffixKind, number> = { prefix: 0, suffix: layout.prefix }
  const limit: Record<AffixKind, number> = { prefix: layout.prefix, suffix: layout.prefix + layout.suffix }
  for (const m of item.mods) {
    if (!OCCUPIES_AFFIX_SLOT.has(m.source) || m.id === null || m.tier === null || !m.kind) continue
    const at = next[m.kind]
    if (at >= limit[m.kind]) continue
    out[at] = m.id
    next[m.kind] = at + 1
  }
  return out
}

/** The equipped item's starting state. A unique or empty slot starts with open lines on the best base of its type. */
export function initialState(ctx: BuilderContext, mode: BuilderMode = 'next'): BuilderState {
  const layout = layoutOf(ctx)
  const base = ctx.equipped?.baseType ?? ''
  return {
    base,
    mode,
    defence: DEFAULT_DEFENCE_SHARE,
    fillResistances: true,
    lines: equippedLines(ctx, layout),
  }
}

/** The mod ids the equipped item holds, as the "before" the plan is compared to. */
function equippedStats(ctx: BuilderContext): Record<string, number> {
  const out: Record<string, number> = {}
  for (const m of ctx.equipped?.mods ?? []) {
    if (!OCCUPIES_AFFIX_SLOT.has(m.source)) continue
    for (const r of m.rolled) out[r.id] = (out[r.id] ?? 0) + r.value
  }
  return out
}

/** What the plan takes off the character: the equipped affix lines, less the locked ones that stay. */
function removedStats(ctx: BuilderContext): Record<string, number> {
  const out = equippedStats(ctx)
  for (const l of lockedLines(ctx)) addStats(out, l.stats, -1)
  return out
}

/**
 * A fresh plan for `mode` from the state's base, defence share and resistance setting. Next step changes at most two
 * of the equipped lines; Best chooses every line.
 */
export function planLines(ctx: BuilderContext, state: BuilderState, mode: BuilderMode): { lines: (string | null)[]; notes: string[] } {
  const layout = layoutOf(ctx)
  const notes: string[] = []
  const p = plannerFor(ctx, state.base, mode)
  if (!p) return { lines: Array(layout.kinds.length).fill(null), notes: [`"${state.base}" isn't in the base data.`] }

  if (mode === 'best') {
    // The whole item is rebuilt: every equipped affix line comes off, locked lines stay.
    const gaps = currentGaps(ctx.defense, removedStats(ctx))
    const lines: (string | null)[] = []
    const used = new Set<string>()
    for (let i = 0; i < layout.kinds.length; i++) {
      const pool = candidates(p, layout.kinds[i]!, used, gaps, wantedCategory(layout, i, state.defence), state.fillResistances)
      const pick = pool[0]
      if (!pick) {
        lines.push(null)
        continue
      }
      lines.push(pick.modId)
      used.add(pick.group)
      const g = resistGrants(floorStats(ctx.tiers, pick.modId))
      for (const t of TYPES) gaps[t] = Math.max(0, gaps[t] - g[t])
    }
    return { lines, notes }
  }

  // Next step: start from the equipped lines, change one or two.
  const start = equippedLines(ctx, layout)
  const gaps = currentGaps(ctx.defense, {})
  type Change = { index: number; modId: string; reason: 'resistance' | 'open' | 'tier'; weight: number }
  const changes: Change[] = []
  const groupOf = (id: string | null) => (id ? ctx.tiers.raw(id)?.g ?? null : null)
  for (let i = 0; i < start.length; i++) {
    const kind = layout.kinds[i]!
    const current = start[i]!
    const others = new Set(start.flatMap((id, j) => (j !== i && id ? [groupOf(id)!] : [])))
    const want = wantedCategory(layout, i, state.defence)
    const pool = candidates(p, kind, others, gaps, want, state.fillResistances)
    const currentCloses = current ? closes(floorStats(ctx.tiers, current), gaps) : 0
    if (!current) {
      const pick = pool[0]
      if (pick) changes.push({ index: i, modId: pick.modId, reason: pick.closes > 0 ? 'resistance' : 'open', weight: pick.closes })
      continue
    }
    const pick = pool.find((c) => c.closes > 0)
    if (state.fillResistances && pick && pick.closes > currentCloses && currentCloses === 0 && !closesAnyResist(ctx.tiers, current)) {
      changes.push({ index: i, modId: pick.modId, reason: 'resistance', weight: pick.closes })
      continue
    }
    // A better tier of the same group the item level reaches.
    const group = groupOf(current)
    const ladder = group ? ctx.tiers.ladder(group, kind, p.tags) : null
    const now = ladder?.entries.find((e) => e.id === current)
    const best = ladder?.entries.find((e) => p.cap === null || e.ilvl <= p.cap)
    if (now && best && best.tier < now.tier) changes.push({ index: i, modId: best.id, reason: 'tier', weight: now.tier - best.tier })
  }
  const order = { resistance: 0, open: 1, tier: 2 } as const
  changes.sort((a, b) => order[a.reason] - order[b.reason] || b.weight - a.weight || a.index - b.index)
  const take = changes.slice(0, 2)
  const lines = [...start]
  for (const c of take) lines[c.index] = c.modId
  if (!take.length) notes.push('Nothing on this item is worth changing next.')
  return { lines, notes }
}

function closesAnyResist(tiers: ModTiers, modId: string): boolean {
  const g = resistGrants(floorStats(tiers, modId))
  return TYPES.some((t) => g[t] > 0)
}

/**
 * Keep a state valid after the base or a line changed: lines that can't spawn on the base, repeat a group already
 * taken, or sit in a kind with no room are emptied. Returns what it dropped, so the sheet can say so.
 */
export function normalizeState(ctx: BuilderContext, state: BuilderState): { state: BuilderState; dropped: string[] } {
  const layout = layoutOf(ctx)
  const tags = ctx.tiers.tagsForBase(state.base)
  const dropped: string[] = []
  const used = new Set<string>()
  const lines = Array.from({ length: layout.kinds.length }, (_, i) => state.lines[i] ?? null).map((id, i) => {
    if (!id) return null
    const raw = ctx.tiers.raw(id)
    const kind = layout.kinds[i]!
    const text = raw?.text ?? id
    if (!raw || raw.t !== (kind === 'prefix' ? 'p' : 's')) {
      dropped.push(`${text}: not a ${kind}`)
      return null
    }
    if (!tags || !ctx.tiers.canSpawn(id, tags)) {
      dropped.push(`${text}: can't roll on ${state.base}`)
      return null
    }
    if (used.has(raw.g)) {
      dropped.push(`${text}: that affix is already on the item`)
      return null
    }
    used.add(raw.g)
    return id
  })
  return { state: { ...state, lines }, dropped }
}

// ---------------------------------------------------------------------------
// Result

export interface ResistanceRow {
  type: string
  max: number
  before: number
  after: number
  underBefore: number
  underAfter: number
}

export interface BuilderResult {
  base: string
  baseChoices: BaseChoice[]
  lines: LineView[]
  locked: LockedLine[]
  /** Why this plans a replacement rather than editing the equipped item. */
  replacement: string | null
  resistances: ResistanceRow[]
  /** Resistances the plan leaves below cap, with the amount. The plan is still allowed. */
  warnings: string[]
  /** Highest item level a chosen line needs; null when no line is chosen. */
  requiredItemLevel: number | null
  /** The item level the equipped item has, when known. */
  itemLevel: number | null
  notes: string[]
  /** What would be written into a PoB code for the damage calculation, or null when the plan can't be written. */
  itemText: string | null
  /** Trade stat requirements: every chosen line at its floor. */
  requirements: StatRequirement[]
  /** Short plain lines: "Added …", "Removed …", "T3 → T1 …". */
  changes: string[]
}

const floorText = (text: string): string => text.replace(/\((-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)\)/g, '$1')

function tierOptions(ctx: BuilderContext, kind: AffixKind, group: string, tags: string[], ilvl: number | null): TierOption[] {
  return ctx.tiers.ladder(group, kind, tags).entries.map((e) => ({
    modId: e.id,
    tier: e.tier,
    ilvl: e.ilvl,
    text: e.text,
    reachable: ilvl === null || e.ilvl <= ilvl,
  }))
}

/** Everything the sheet shows for a state. */
export function evaluate(ctx: BuilderContext, input: BuilderState): BuilderResult {
  const { state } = normalizeState(ctx, input)
  const layout = layoutOf(ctx)
  const tags = ctx.tiers.tagsForBase(state.base) ?? []
  const locked = lockedLines(ctx)
  const replacement = replacementReason(ctx)
  const itemLevel = ctx.equipped?.itemLevel ?? null
  const start = equippedLines(ctx, layout)

  // Lines
  const planner = plannerFor(ctx, state.base, state.mode)
  const gapsNow = currentGaps(ctx.defense, removedStats(ctx))
  const chosenStats: Record<string, number> = {}
  for (const id of state.lines) if (id) addStats(chosenStats, floorStats(ctx.tiers, id))
  const gapsAfterOthers = (index: number): Gaps => {
    // The gap a line sees: what is under cap once every OTHER chosen line is counted.
    const others: Record<string, number> = {}
    state.lines.forEach((id, j) => {
      if (id && j !== index) addStats(others, floorStats(ctx.tiers, id))
    })
    const g = resistGrants(others)
    const out: Gaps = { ...gapsNow }
    for (const t of TYPES) out[t] = Math.max(0, gapsNow[t] - g[t])
    return out
  }
  const lines: LineView[] = layout.kinds.map((kind, i) => {
    const modId = state.lines[i] ?? null
    const raw = modId ? ctx.tiers.raw(modId) : null
    const group = raw?.g ?? null
    const used = new Set(state.lines.flatMap((id, j) => (j !== i && id ? [ctx.tiers.raw(id)!.g] : [])))
    const gaps = gapsAfterOthers(i)
    const top = planner ? candidates(planner, kind, used, gaps, wantedCategory(layout, i, state.defence), state.fillResistances).slice(0, 3) : []
    const choices = [...top]
    if (modId && raw && group && !top.some((c) => c.group === group)) {
      const ladder = ctx.tiers.ladder(group, kind, tags)
      const e = ladder.entries.find((x) => x.id === modId)
      if (e) choices.unshift(entryChoice(ctx.tiers, e, gaps))
    }
    const ladder = group ? ctx.tiers.ladder(group, kind, tags) : null
    const entry = ladder?.entries.find((e) => e.id === modId) ?? null
    return {
      index: i,
      kind,
      modId,
      group,
      tier: entry?.tier ?? null,
      tiers: ladder?.entries.length ?? null,
      ilvl: raw?.lvl ?? null,
      text: raw?.text ?? null,
      choices,
      tierOptions: group ? tierOptions(ctx, kind, group, tags, itemLevel) : [],
      changed: modId !== start[i],
    }
  })

  // Resistances: equipped affix lines out, plan's lines in (floor rolls), base implicit swap.
  const delta: Record<string, number> = {}
  const own = ctx.equipped
  const keepStats: Record<string, number> = {}
  for (const l of locked) addStats(keepStats, l.stats)
  const equipped = equippedStats(ctx)
  addStats(delta, equipped, -1)
  addStats(delta, keepStats, 1)
  addStats(delta, chosenStats, 1)
  const notes: string[] = []
  if (own && state.base !== own.baseType && ctx.catalog) {
    const was = baseImplicitStats(ctx, own.baseType, own)
    const now = implicitStats(ctx.catalog.get(state.base)?.implicit ?? [])
    addStats(delta, was, -1)
    addStats(delta, now, 1)
    if (Object.keys(now).length || Object.keys(was).length) notes.push('Implicit resistances are counted at the lowest roll of the new base.')
    notes.push("Runes, sockets and enchants on the equipped base don't carry to a new base.")
  }
  const rows = draftResistances(ctx.defense, delta)
  const resistances: ResistanceRow[] = rows.map((r) => ({
    type: r.type,
    max: r.maxAfter,
    before: r.before,
    after: r.after,
    underBefore: Math.max(0, r.max - r.before),
    underAfter: r.underCapAfter,
  }))
  const warnings = resistances
    .filter((r) => r.underAfter > 0 && r.underAfter > r.underBefore)
    .map((r) => `${capitalize(r.type)} resistance ends ${Math.ceil(r.underAfter)}% below the cap${r.underBefore > 0 ? ` (it was ${Math.ceil(r.underBefore)}% below)` : ''}.`)

  // Limits the plan can break by hand
  if (itemLevel !== null) {
    for (const l of lines) if (l.ilvl !== null && l.ilvl > itemLevel && state.mode === 'next') notes.push(`${l.text ?? 'A line'} needs item level ${l.ilvl}; this item is ${itemLevel}.`)
  }
  if (!ctx.catalog?.get(state.base)) notes.push(`"${state.base}" isn't in the base data.`)

  const chosen = lines.filter((l) => l.modId)
  const required = chosen.length ? Math.max(...chosen.map((l) => l.ilvl ?? 0)) : null

  const requirements: StatRequirement[] = []
  for (const [statId, min] of Object.entries(chosenStats)) if (min > 0) requirements.push({ statId, min })

  return {
    base: state.base,
    baseChoices: baseChoices(ctx, state.base),
    lines,
    locked,
    replacement,
    resistances,
    warnings,
    requiredItemLevel: required,
    itemLevel,
    notes,
    itemText: itemTextOf(ctx, state, lines, locked),
    requirements,
    changes: describeChanges(ctx, state, lines, start),
  }
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function implicitStats(lines: readonly string[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const r of implicitResistances([...lines])) out[RESIST_STAT[r.type]!] = (out[RESIST_STAT[r.type]!] ?? 0) + r.min
  return out
}

function baseImplicitStats(ctx: BuilderContext, base: string, item: ItemAnalysis): Record<string, number> {
  const out: Record<string, number> = {}
  for (const m of item.mods) {
    if (m.source !== 'implicit') continue
    for (const r of m.rolled) out[r.id] = (out[r.id] ?? 0) + r.value
  }
  const rolled = TYPES.some((t) => out[RESIST_STAT[t]!])
  if (rolled) return out
  return implicitStats(ctx.catalog?.get(base)?.implicit ?? [])
}

function describeChanges(ctx: BuilderContext, state: BuilderState, lines: LineView[], start: (string | null)[]): string[] {
  const out: string[] = []
  const own = ctx.equipped
  if (own && state.base !== own.baseType) out.push(`Base: ${own.baseType} → ${state.base}`)
  lines.forEach((l, i) => {
    const before = start[i] ?? null
    if (before === l.modId) return
    const was = before ? ctx.tiers.raw(before) : null
    const now = l.modId ? ctx.tiers.raw(l.modId) : null
    if (was && now && was.g === now.g) {
      const was2 = ctx.tiers.ladderFor(before!, ctx.tiers.tagsForBase(state.base) ?? [])?.entries.find((e) => e.id === before)
      out.push(`${was2 ? `T${was2.tier}` : 'Tier'} → T${l.tier ?? '?'}: ${now.text ?? l.modId}`)
    } else if (now && !was) out.push(`Add ${l.kind}: ${now.text ?? l.modId}`)
    else if (was && !now) out.push(`Remove ${l.kind}: ${was.text ?? before}`)
    else if (was && now) out.push(`Replace ${was.text ?? before} with ${now.text ?? l.modId}`)
  })
  return out
}

// ---------------------------------------------------------------------------
// PoB item text and trade

/**
 * The plan as PoB item text, for the engine. Lines at their floor roll. Same base: the equipped item's implicits,
 * enchants and runes are kept as PoB wrote them; a different base brings its own implicits at the lowest roll.
 * Null when the plan has no base or there is no equipped item to take the rest from.
 */
function itemTextOf(ctx: BuilderContext, state: BuilderState, lines: LineView[], locked: LockedLine[]): string | null {
  const base = ctx.catalog?.get(state.base)
  if (!base) return null
  const own = ctx.equipped
  const sameBase = !!own && own.baseType === state.base && !replacementReason(ctx)
  const implicit: string[] = sameBase
    ? own!.mods.filter((m) => !OCCUPIES_AFFIX_SLOT.has(m.source) && (m.source === 'implicit' || m.source === 'enchant' || m.source === 'rune')).map((m) => m.text)
    : base.implicit.map(floorText)
  const explicit = [...lines.flatMap((l) => (l.text ? [floorText(l.text)] : [])), ...locked.map((l) => l.text)]
  const head = ['Rarity: RARE', 'Item Builder Plan', state.base]
  if (own?.itemLevel != null) head.push(`Item Level: ${own.itemLevel}`)
  head.push(`Implicits: ${implicit.length}`)
  return [...head, ...implicit, ...explicit].join('\n')
}

/**
 * A trade2 search link for the plan, or null when no line has a trade id. The base is fixed and a listing must carry
 * all but one of the mapped lines at their floor roll; lines with no trade id are named, never guessed.
 */
export function builderTradeLink(
  result: Pick<BuilderResult, 'base' | 'requirements'>,
  map: TradeStatMap,
  league: string,
): { url: string | null; unmapped: string[] } {
  const variant = buildTradeQueries({ baseType: result.base, mustKeep: [], wanted: result.requirements }, map).find((v) => v.name === 'wider')
  const unmapped = variant?.unmapped.map((u) => u.statId) ?? []
  const filters = variant?.query.query.stats.flatMap((s) => s.filters) ?? []
  if (!variant || !filters.length) return { url: null, unmapped }
  const built = buildTradeUrl(league, variant.query)
  return { url: built.ok ? built.url : null, unmapped }
}
