/**
 * From a PoB snapshot to the mini-calc's inputs (Batch 3): the main-hand weapon with its local mods applied
 * (or the shield, for a skill that hits with it), the mod lines of every other item and of the allocated tree, the skill
 * gem's level data, the supports' effects and the conditions the code's config switches on. Pure: the game data is passed in.
 *
 * Every mod line is read by `parseModLine`. A line that touches offence and is not read is returned in `unread`, so
 * the estimate says what it was built without.
 */

import { ELEMENTS, parseModLine, type DamageType, type Mod } from './parse.js'
import { zeroTypes, type TypeMap } from './conversion.js'
import { accuracyAt } from './pass.js'
import type { PassInput, PassSkill, Weapon } from './pass.js'
import { typeExpressionMatches } from '../gems/catalog.js'
import { passiveTreeNameOf } from '../pob/to-model.js'
import { declaredTreeDiffers } from '../tree/index.js'
import { activeConfigSet, activeItemSet, activeSkillSet, activeSpec, liveWeaponSet, splitTree, weaponSetSlotName, type PobGem, type PobSnapshot, type PobSocketGroup } from '../pob/snapshot.js'

export interface BaseRow {
  type: string
  weapon: { AttackRateBase: number; CritChanceBase: number; PhysicalMin: number; PhysicalMax: number; ReloadTimeBase?: number } | null
}
/** A skill that hits with the shield (PoB's `shieldAttack` flag): the shield as its weapon, per gem level. */
export interface ShieldLevels {
  /** Added physical damage counts once per this much of the shield's `of` stats together. */
  per: number
  of: ('Armour' | 'Evasion')[]
  /** [minimum, maximum, added minimum per `per`, added maximum per `per`, attack time (ms), crit chance (%)]. */
  levels: [number, number, number, number, number, number][]
}
export interface SkillLevelRow {
  castTime: number
  flags: string[]
  constants: [string, number][]
  /** Per gem level: [baseMultiplier, attackSpeedMultiplier, cooldown (s, 0: none), storedUses, levelRequirement (0: unknown), additionalAttackTime (s)]. */
  levels: [number, number, number?, number?, number?, number?][]
  /** The gem's quality stats: [stat, value per 1% quality]. */
  quality?: [string, number][]
  /** A trap's hit, when the gem's own effect is only the throw. PoB calculates the trap from it; it has no cooldown. */
  hit?: { flags: string[]; constants: [string, number][]; types: string[]; levels: [number][]; alwaysHits?: true }
  /** The hit can't be evaded (PoB's `cannotBeEvaded`). */
  alwaysHits?: true
  /** With two weapons it strikes with both at once (PoB's `doubleHitsWhenDualWielding`). */
  doubleHits?: true
  /** A crossbow ammunition skill: bolts per clip by gem level, its own reload modifier and its quality stats. */
  ammo?: { levels: number[]; reload: number; quality: [string, number][] }
  /** For a `shieldAttack` skill used by hand; absent when another skill triggers it (it has no attack time). */
  shield?: ShieldLevels
  /** A buff's per-level added damage per stack (min, max stats), indexed by gem level - 1. */
  buffStats?: { stats: string[]; levels: number[][] }
}
export interface SupportEffect {
  stat: string
  value: number
  mods: { name: string; type: string; flags: string[]; conditional: boolean; conditions?: string[]; tags?: ModTag[] }[]
  /** The mapping comes from PoB's global Data/SkillStatMap.lua (the stat has no entry in the support's own statMap). */
  global?: boolean
}
/** One of PoB's mod tags as `pob-skills.json` carries it (Condition, MultiplierThreshold, DistanceRamp, ...). */
export interface ModTag {
  type: string
  var?: string
  neg?: boolean
  threshold?: number
  ramp?: [number, number][]
}
export interface SupportRow {
  name: string
  effects: SupportEffect[]
  unmapped: { stat: string; value: number }[]
  /** PoB's skill-type expressions the supported skill must match / must not match (`pob-skills.json`). */
  require?: string[]
  exclude?: string[]
}
export interface OffenceData {
  bases: Record<string, BaseRow>
  skillLevels: Record<string, SkillLevelRow>
  /** Active skill name → PoB skill types (`Attack`, `Melee`, `Projectile`, `Area`, ...). */
  skillTypes: Record<string, string[]>
  supports: SupportRow[]
  /** Passive node id → `{ s: stat lines }`. */
  treeNodes: Record<string, { n?: string; s?: string[]; v?: Record<string, string[]> }>
  /** The tree data's `treeName`, checked against the code's own tree version. Absent: only node coverage is checked. */
  treeName?: string
  /** Skill name → the Elemental Exposure it puts on the enemy (`skill-levels.json` `exposure`). */
  exposure?: Record<string, number>
  /** Enemy resistance in percent when the code's config gives none; `DEFAULT_ENEMY_RESIST` when omitted. */
  defaultResist?: TypeMap
}

/** Enemy resistances when the code's config has neither a value nor a placeholder: the placeholders PoB2 saved in both reference codes. */
/** PoB2's enemy distance placeholder (ConfigOptions `enemyDistance`, defaultPlaceholderState 20 units). */
const DEFAULT_ENEMY_DISTANCE = 20

export const DEFAULT_ENEMY_RESIST: Readonly<TypeMap> = Object.freeze({ physical: 0, lightning: 50, cold: 50, fire: 50, chaos: 0 })

const ENEMY_RESIST_KEYS = { lightning: 'enemyLightningResist', cold: 'enemyColdResist', fire: 'enemyFireResist', chaos: 'enemyChaosResist' } as const

/**
 * The enemy the code was calculated against: each field as the player typed it, else the placeholder PoB saved beside
 * it (the default it calculated with), else the game default. Armour Broken zeroes the armour, as PoB's config does.
 */
export function enemyFromConfig(snap: PobSnapshot, fallback: Readonly<TypeMap> = DEFAULT_ENEMY_RESIST): { resist: TypeMap; armour: number; evasion: number; physicalReduction: number; fullyBroken: boolean; criticalWeaknessStacks: number } {
  const set = activeConfigSet(snap)
  const read = (key: string): number | null => {
    const v = set?.inputs[key] ?? set?.placeholders[key]
    return typeof v === 'number' && Number.isFinite(v) ? v : null
  }
  const resist: TypeMap = { ...fallback }
  for (const [t, key] of Object.entries(ENEMY_RESIST_KEYS) as [keyof typeof ENEMY_RESIST_KEYS, string][]) resist[t] = read(key) ?? fallback[t]
  // PoB: Armour Broken with no stack count (or 0) is Fully Broken (armour overridden to 0); a count of N breaks N armour.
  const broken = set?.inputs.conditionEnemyArmourBroken === true
  const stacks = typeof set?.inputs.multiplierArmourBreak === 'number' ? set.inputs.multiplierArmourBreak : 0
  const fullyBroken = broken && stacks < 1
  const armour = Math.max(0, read('enemyArmour') ?? 0)
  // Critical Weakness (PoE2 1.0): stacks default to 10 (the placeholder), clamped to 0-10.
  const weak = set?.inputs.conditionEnemyCriticalWeakness === true
  const stackInput = read('enemyCriticalWeaknessStacks')
  return {
    resist,
    armour: fullyBroken ? 0 : broken ? Math.max(0, armour - stacks) : armour,
    evasion: Math.max(0, read('enemyEvasion') ?? 0),
    physicalReduction: read('enemyPhysicalReduction') ?? 0,
    fullyBroken,
    criticalWeaknessStacks: weak ? Math.min(10, Math.max(0, stackInput ?? 10)) : 0,
  }
}

export interface SkillInput {
  group: number
  name: string
  supports: string[]
  /** Null when the skill is not estimated; `reason` says why. */
  input: PassInput | null
  reason: string | null
  /** Offence-relevant lines the calc could not read. */
  unread: string[]
  gemLevel: number
}

/** PoB2's `ExposureEffectOnSelf` on a boss: 50% less (ConfigOptions `enemyIsBoss`, which defaults to a Pinnacle boss). */
const BOSS_EXPOSURE_EFFECT = 0.5

/** The strongest Elemental Exposure an enabled skill puts on the enemy, as a resistance reduction (CalcPerform.lua:3777-3800). */
function enemyExposure(groups: readonly PobSocketGroup[], data: OffenceData, boss: boolean): number {
  const all = groups.filter((g) => g.enabled).flatMap((g) => g.gems.filter(isActive).map((x) => data.exposure?.[x.nameSpec] ?? 0))
  return Math.floor(Math.max(0, ...all) * (boss ? BOSS_EXPOSURE_EFFECT : 1))
}

/** The weapon set a group is used with, as PoB's GetSocketGroupWeaponSet: the live set, else the first it is allowed in. */
function groupWeaponSet(g: PobSocketGroup, live: 1 | 2 | 3): 1 | 2 | 3 {
  if (g[`set${live}`]) return live
  return ([1, 2, 3] as const).find((n) => g[`set${n}`]) ?? live
}

/** The config input ids that switch a condition on, and the condition each is. */
const CONFIG_CONDITIONS: Record<string, string> = {
  conditionCritRecently: 'critRecently',
  conditionNonCritRecently: 'nonCritRecently',
  conditionEnemyChilled: 'enemyChilled',
  conditionEnemyShocked: 'enemyShocked',
  conditionEnemyDazed: 'enemyDazed',
  conditionEnemyFrozen: 'enemyFrozen',
  conditionEnemyIgnited: 'enemyIgnited',
  conditionEnemyBurning: 'enemyBurning',
  conditionEnemyBleeding: 'enemyBleeding',
  conditionChilledEnemyRecently: 'chilledRecently',
  conditionShockedEnemyRecently: 'shockedRecently',
  conditionFrozenEnemyRecently: 'frozenRecently',
  conditionIgnitedEnemyRecently: 'ignitedRecently',
  conditionBeenHitRecently: 'hitRecently',
  // PoE2 1.0 combat-state conditions (PoB2 0.25.0 #2705/#2706).
  conditionReloadedRecently: 'reloadedRecently',
  conditionUsingLifeFlask: 'usedLifeFlask',
  conditionUsingManaFlask: 'usedManaFlask',
  conditionEnemyCriticalWeakness: 'enemyCriticalWeakness',
}

export function configConditions(snap: PobSnapshot): Set<string> {
  const out = new Set<string>()
  const inputs = activeConfigSet(snap)?.inputs ?? {}
  for (const [id, key] of Object.entries(CONFIG_CONDITIONS)) if (inputs[id] === true) out.add(key)
  // PoB reads "if you've consumed a Power Charge recently" as a Removable-charge multiplier (limit 1): on when charges are used.
  if (inputs.usePowerCharges === true && inputs.overridePowerCharges !== 0) out.add('consumedPowerCharge')
  if (inputs.useFrenzyCharges === true && inputs.overrideFrenzyCharges !== 0) out.add('consumedFrenzyCharge')
  if (inputs.useEnduranceCharges === true && inputs.overrideEnduranceCharges !== 0) out.add('consumedEnduranceCharge')
  // An ignited enemy is burning (PoB `implyCond = "Burning"`).
  if (out.has('enemyIgnited')) out.add('enemyBurning')
  // Either flask kind implies "used a flask" (PoB `implyCond = UsingFlask`).
  if (out.has('usedLifeFlask') || out.has('usedManaFlask')) out.add('usedFlask')
  return out
}

/** PoB2 `data.gameConstants["BaseMaximumRage"]`. */
const BASE_MAXIMUM_RAGE = 30

/** Config counters the mods can scale with. */
export function configCounters(snap: PobSnapshot): Record<string, number> {
  const inputs = activeConfigSet(snap)?.inputs ?? {}
  const n = (id: string) => (typeof inputs[id] === 'number' ? (inputs[id] as number) : 0)
  // PoB caps the typed Rage at maximum Rage and saves the result. Without it, the build's own maximum isn't known.
  const rage = snap.playerStats.Rage ?? Math.min(n('multiplierRage'), BASE_MAXIMUM_RAGE)
  return { combo: n('multiplierCombo'), rage }
}

/**
 * A sentence PoB stores over two lines, put back together ("... 30% chance to not" / "expend Ammunition if ..."). As PoB's
 * `ProcessStats`: only when the first line reads as nothing and the two together read as a modifier.
 */
function joinWrapped(lines: readonly string[]): string[] {
  const out: string[] = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    const next = lines[i + 1]
    const joined = next && /^[a-z]/.test(next) && !parseModLine(line)?.length ? `${line} ${next}` : null
    if (joined && parseModLine(joined)?.length) {
      out.push(joined)
      i++
    } else out.push(line)
  }
  return out
}

/** An item's mod lines (after the `Implicits: N` line), with PoB's `{...}` tags stripped. */
function itemLines(raw: string): string[] {
  const lines = raw.split('\n')
  const at = lines.findIndex((l) => /^Implicits:/.test(l))
  return joinWrapped((at < 0 ? [] : lines.slice(at + 1)).map((l) => l.replace(/\{[^}]*\}/g, '').trim()).filter(Boolean))
}

function quality(raw: string): number {
  const m = /^Quality: (\d+)/m.exec(raw)
  return m ? Number(m[1]) : 0
}

/** The item's base row: an exact header line, else the longest base name inside one (a magic item's single name line). */
function findBase(raw: string, bases: Record<string, BaseRow>): BaseRow | undefined {
  const header = raw.split('\n').slice(0, 6).map((l) => l.trim()).filter((l) => l && !/^Rarity:/.test(l))
  const exact = header.find((l) => bases[l])
  if (exact) return bases[exact]
  let best: string | undefined
  for (const name of Object.keys(bases)) if ((!best || name.length > best.length) && header.some((l) => l.includes(name))) best = name
  return best ? bases[best] : undefined
}

const SHIELD_TYPES: ReadonlySet<string> = new Set(['Buckler', 'Crest Shield', 'Targe', 'Tower Shield'])

/** A shield's armour and evasion as PoB wrote them on the item, its own modifiers and quality included. */
interface Shield {
  Armour: number
  Evasion: number
  /** The item states neither. */
  unstated: boolean
}

function readShield(raw: string, bases: Record<string, BaseRow>): Shield | null {
  if (!SHIELD_TYPES.has(findBase(raw, bases)?.type ?? '')) return null
  const stat = (name: string) => new RegExp(`^${name}: (\\d+)`, 'm').exec(raw)?.[1]
  const [armour, evasion] = [stat('Armour'), stat('Evasion')]
  return { Armour: Number(armour ?? 0), Evasion: Number(evasion ?? 0), unstated: armour === undefined && evasion === undefined }
}

/** The shield as the attack's weapon (PoB CalcOffence.lua:2805-2830, SkillStatMap.lua:2440-2503). */
function shieldWeapon(shield: Shield, row: ShieldLevels, level: number): Weapon {
  const [min, max, addMin, addMax, attackTime, critChance] = row.levels[Math.min(row.levels.length, level) - 1]!
  const stacks = Math.floor(row.of.reduce((a, stat) => a + shield[stat], 0) / row.per)
  return {
    type: 'Shield',
    min: { ...zeroTypes(), physical: min + addMin * stacks },
    max: { ...zeroTypes(), physical: max + addMax * stacks },
    critChance,
    attackRate: 1000 / attackTime,
  }
}

/** The weapon in `Weapon 1` with its own mods folded in (PoB's local modifiers). */
function readWeapon(raw: string, bases: Record<string, BaseRow>, unread: string[]): { weapon: Weapon | null; rest: Mod[]; reason?: string } {
  const base = findBase(raw, bases)
  if (!base?.weapon) return { weapon: null, rest: [], reason: 'the main hand is not a weapon this calc knows' }

  const min = zeroTypes()
  const max = zeroTypes()
  min.physical = base.weapon.PhysicalMin
  max.physical = base.weapon.PhysicalMax
  let physInc = quality(raw)
  let critFlat = 0
  let critInc = 0
  let speedInc = 0
  let reloadInc = 0
  const rest: Mod[] = []
  for (const line of itemLines(raw)) {
    const mods = parseModLine(line)
    if (mods === null) {
      unread.push(line)
      continue
    }
    for (const m of mods) {
      if (m.kind === 'add' && m.stat === 'added' && !m.global) {
        min[m.dmg as DamageType] += m.value
        max[m.dmg as DamageType] += m.max ?? m.value
      } else if (m.kind === 'inc' && m.stat === 'damage' && m.dmg === 'physical' && !m.scope && !m.when) physInc += m.value
      else if (m.kind === 'base' && m.stat === 'critChance' && !m.scope) critFlat += m.value
      else if (m.kind === 'inc' && m.stat === 'critChance' && !m.scope && !m.when) critInc += m.value
      else if (m.kind === 'inc' && m.stat === 'speed' && m.scope === 'attack' && !m.weapon && !m.when) speedInc += m.value
      else if (m.kind === 'inc' && m.stat === 'reloadSpeed' && !m.when) reloadInc += m.value
      else rest.push(m)
    }
  }
  min.physical *= 1 + physInc / 100
  max.physical *= 1 + physInc / 100
  return {
    weapon: {
      type: base.type,
      min,
      max,
      critChance: (base.weapon.CritChanceBase + critFlat) * (1 + critInc / 100),
      // PoB Item.lua rounds the weapon's rate to hundredths.
      attackRate: Math.round(base.weapon.AttackRateBase * (1 + speedInc / 100) * 100) / 100,
      // PoB Item.lua: local attack speed shortens the reload too, and the time is rounded to hundredths.
      ...(base.weapon.ReloadTimeBase ? { reloadTime: Math.round((base.weapon.ReloadTimeBase / (1 + (speedInc + reloadInc) / 100)) * 100) / 100 } : {}),
    },
    rest,
  }
}

const SUPPORT_DAMAGE: Record<string, Mod['dmg']> = {
  Damage: undefined, PhysicalDamage: 'physical', ElementalDamage: 'elemental', FireDamage: 'fire', ColdDamage: 'cold', LightningDamage: 'lightning', ChaosDamage: 'chaos',
}

/** What a support mod's PoB tags are evaluated against: the code's config. */
interface Gates {
  /** A config condition (`condition<Var>`) is switched on. */
  on: (v: string) => boolean
  /** A config multiplier (`multiplier<Var>`), 0 when unset. */
  counter: (v: string) => number
  /** Distance to the enemy in units (PoB's `enemyDistance`, default 20). */
  distance: number
  /** The life one use of the skill costs; absent when the code doesn't save it. */
  lifeCost?: number
}

/** PoB's ModStore EvalMod for a DistanceRamp: the factor at `d`, linear between the ramp's points, flat outside them. */
export function rampFactor(ramp: readonly [number, number][], d: number): number {
  if (!ramp.length) return 1
  if (d <= ramp[0]![0]) return ramp[0]![1]
  const last = ramp[ramp.length - 1]!
  if (d >= last[0]) return last[1]
  for (let i = 0; i < ramp.length - 1; i++) {
    const [d0, f0] = ramp[i]!
    const [d1, f1] = ramp[i + 1]!
    if (d <= d1) return f0 + ((f1 - f0) * (d - d0)) / (d1 - d0)
  }
  return last[1]
}

/**
 * The factor PoB's tags put on a mod's value under the code's config (0: off), or null when a tag is one this calc
 * cannot evaluate. A Condition reads `condition<Var>` (negated when `neg`), a MultiplierThreshold reads
 * `multiplier<Var>` against its threshold, a DistanceRamp scales by the enemy distance.
 */
function tagFactor(tags: readonly ModTag[], g: Gates): number | null {
  let f = 1
  for (const t of tags) {
    if (t.type === 'Condition' && t.var) f *= g.on(t.var) !== (t.neg === true) ? 1 : 0
    else if (t.type === 'MultiplierThreshold' && t.var && typeof t.threshold === 'number') f *= (g.counter(t.var) >= t.threshold) !== (t.neg === true) ? 1 : 0
    else if (t.type === 'DistanceRamp' && t.ramp) f *= rampFactor(t.ramp, g.distance)
    else return null
  }
  return f
}

/** Atalui's Bloodletting: damage gained per life the skill costs; the step and the limit are only in the stat's name. */
const GAIN_PER_LIFE_COST = /^gain_%_of_damage_as_(physical|fire|cold|lightning|chaos)_per_(\d+)_life_cost_up_to_(\d+)_%$/

/** A support's effects as mods. A conditional effect applies when its PoB tags hold in the config; else it is reported. */
function supportMods(row: SupportRow, unread: string[], gates: Gates, skipConditionalGain = false): Mod[] {
  const out: Mod[] = []
  let pen: RegExpExecArray | null
  for (const e of row.effects) {
    const before = out.length
    const unreadBefore = unread.length
    let skipped = false
    const perCost = GAIN_PER_LIFE_COST.exec(e.stat)
    if (perCost && gates.lifeCost !== undefined) {
      const value = Math.min(Number(perCost[3]), e.value * Math.floor(gates.lifeCost / Number(perCost[2])))
      out.push({ kind: 'gain', value, to: perCost[1] as DamageType, text: `${row.name}: ${e.stat}` })
      continue
    }
    for (const m of e.mods) {
      // Damage over time only (PoB ModFlag.Dot): never part of a hit.
      if (m.flags.includes('Dot')) continue
      let value = e.value
      if (m.conditional) {
        // Evaluate PoB's own tags when this calc knows every one of them; otherwise every named condition must be on.
        const f = (m.tags ? tagFactor(m.tags, gates) : null) ?? (m.conditions?.length && m.conditions.every(gates.on) ? 1 : 0)
        if (!f) {
          unread.push(`${row.name}: ${e.stat} (conditional)`)
          continue
        }
        value = e.value * f
      }
      // An active conditional gain buff is applied once, from the all-groups buff pass.
      if (skipConditionalGain && m.conditional && /^DamageGainAs/.test(m.name)) {
        skipped = true
        continue
      }
      const text = `${row.name}: ${e.stat}`
      const kind = m.type === 'MORE' ? 'more' : m.type === 'INC' ? 'inc' : null
      if (!kind && !(m.type === 'BASE' && (/^(DamageGainAs|CrossbowBoltCount$|ChanceToNotConsumeAmmo$)/.test(m.name) || m.name.endsWith('Penetration')))) continue
      const flag = { ...(m.flags.includes('Attack') ? { scope: 'attack' as const } : {}), ...(m.flags.includes('Melee') ? { melee: true as const } : {}), ...(m.flags.includes('Area') ? { area: true as const } : {}) }
      if (m.name in SUPPORT_DAMAGE) out.push({ kind: kind!, stat: 'damage', value, dmg: SUPPORT_DAMAGE[m.name], text, ...flag })
      else if (m.name === 'MaxPhysicalDamage') out.push({ kind: kind!, stat: 'maxDamage', value, dmg: 'physical', text, ...flag })
      else if (/^DamageGainAs(Physical|Fire|Cold|Lightning|Chaos)$/.test(m.name) && m.type === 'BASE')
        out.push({ kind: 'gain', value, to: m.name.slice('DamageGainAs'.length).toLowerCase() as DamageType, text, ...flag })
      else if (m.name === 'Speed') {
        // A globally mapped speed stat carries PoB's ModFlag (Data/SkillStatMap.lua:2214 `attack_speed_+%` → Attack).
        const scope = e.global && m.flags.includes('Attack') ? 'attack' : e.global && m.flags.includes('Cast') ? 'spell' : 'skill'
        out.push({ kind: kind!, stat: 'speed', value, scope, text })
      }
      // A "-%" stat is a reduction: PoB's stat map flips it (`mult = -1`), which pob-skills.json does not carry.
      else if (m.name === 'ReloadSpeed') out.push({ kind: kind!, stat: 'reloadSpeed', value: e.stat.includes('_-%') ? -value : value, text })
      else if (m.name === 'CrossbowBoltCount') out.push({ kind: 'base', stat: 'bolts', value, text })
      else if (m.name === 'ChanceToNotConsumeAmmo') out.push({ kind: 'base', stat: 'noConsume', value, text })
      else if (m.name === 'CritChance') out.push({ kind: kind!, stat: 'critChance', value, text, ...flag })
      else if (m.name === 'CritMultiplier') out.push({ kind: kind!, stat: 'critBonus', value, text, ...flag })
      // PoB's <Type>Penetration BASE (Data/SkillStatMap.lua:1107 `base_penetrate_elemental_resistances_%` →
      // ElementalPenetration); CalcOffence subtracts it from the enemy resistance like core's pass.ts `pen`.
      else if (m.type === 'BASE' && (pen = /^(Fire|Cold|Lightning|Chaos|Elemental)Penetration$/.exec(m.name))) {
        const types = pen[1] === 'Elemental' ? ELEMENTS : [pen[1]!.toLowerCase() as DamageType]
        for (const dmg of types) out.push({ kind: 'pen', value, dmg, text, ...flag })
      }
    }
    // A global mapping core has no reader for: report damage stats rather than drop them silently.
    if (e.global && !skipped && out.length === before && unread.length === unreadBefore && /damage|penetrat/.test(e.stat) && e.value !== 0) unread.push(`${row.name}: ${e.stat}`)
  }
  for (const u of row.unmapped) {
    if (u.stat === 'attack_speed_+%') out.push({ kind: 'inc', stat: 'speed', value: u.value, scope: 'attack', text: `${row.name}: ${u.stat}` })
    else if (/damage/.test(u.stat) && u.value !== 0) unread.push(`${row.name}: ${u.stat}`)
  }
  return out
}

/** Supports' stats that add cooldown uses (PoB2 SkillStatMap → AdditionalCooldownUses), and the skill type each needs or must lack. */
const COOLDOWN_USE_STATS: Record<string, (types: ReadonlySet<string>) => boolean> = {
  'base_limit_+': () => true,
  base_added_cooldown_count: () => true,
  support_added_cooldown_count_if_not_instant: (t) => !t.has('Instant'),
  'support_storm_skill_limit_+': (t) => t.has('Storm'),
}

/**
 * A gem's quality stats as mods (PoB2 buildSkillInstanceStats: each stat is truncated value-per-quality × quality).
 * Stats the calc cannot read are reported when they touch damage.
 */
function qualityMods(name: string, stats: readonly [string, number][], quality: number, unread: string[]): Mod[] {
  const out: Mod[] = []
  if (quality <= 0) return out
  for (const [stat, per] of stats) {
    const value = Math.trunc(per * quality)
    if (!value) continue
    const text = `${name} quality ${quality}%: ${stat}`
    if (stat === 'attack_speed_+%') out.push({ kind: 'inc', stat: 'speed', value, scope: 'attack', text })
    else if (stat === 'base_cooldown_speed_+%') out.push({ kind: 'inc', stat: 'cooldownRecovery', value, text })
    else if (stat === 'active_skill_critical_strike_chance_+%_final') out.push({ kind: 'more', stat: 'critChance', value, text })
    else if (stat === 'active_skill_lightning_damage_+%_final') out.push({ kind: 'more', stat: 'damage', value, dmg: 'lightning', text })
    else if (/damage|speed|critical/.test(stat)) unread.push(text)
  }
  return out
}

function conversionOf(constants: [string, number][]): [DamageType, DamageType, number][] {
  const out: [DamageType, DamageType, number][] = []
  for (const [stat, value] of constants) {
    const m = /^active_skill_base_(physical|fire|cold|lightning|chaos)_damage_%_to_convert_to_(physical|fire|cold|lightning|chaos)$/.exec(stat)
    if (m) out.push([m[1] as DamageType, m[2] as DamageType, value])
  }
  return out
}

/**
 * Buff skills that add damage to the other attacks, and when PoB applies each.
 * Charged Staff: `charged_staff_attack_{minimum,maximum}_added_lightning_damage_per_stack` (its `buffStats`) × consumed
 * Power Charges (the pinned PoB2 release (apps/web/pob-calc.lock.json pinCommit), Data/Skills/act_int.lua: Multiplier `RemovablePowerCharge`, effectCond `UsePowerCharges`);
 * the buff needs a quarterstaff.
 */
const ATTACK_BUFFS: Record<string, { dmg: DamageType; line: string; on: (inputs: Readonly<Record<string, unknown>>, weapon: string | undefined) => boolean }> = {
  'Charged Staff': {
    dmg: 'lightning',
    line: 'added Lightning damage per consumed Power Charge',
    on: (inputs, weapon) => weapon === 'Quarterstaff' && inputs.usePowerCharges === true && inputs.overridePowerCharges !== 0,
  },
}

/**
 * Seconds between Ancestral Call's boosted strikes when one of `sups` is an Ancestral Call that can support a skill of
 * these types, else undefined. PoB2 skips the boost for Vaal, Channelling and proxy-used skills (CalcOffence).
 */
function ancestralCallOf(sups: readonly PobGem[], data: OffenceData, types: readonly string[]): number | undefined {
  const set = new Set(types)
  if (['Vaal', 'Channel', 'OtherThingUsesSkill'].some((t) => set.has(t))) return undefined
  for (const s of sups) {
    const sr = data.supports.find((x) => x.name === s.nameSpec)
    const ms = sr?.unmapped.find((u) => u.stat === 'ancestral_call_spirit_strike_interval_ms')?.value
    if (!sr || !ms) continue
    if (sr.exclude?.length && typeExpressionMatches(sr.exclude, set)) continue
    if (sr.require?.length && !typeExpressionMatches(sr.require, set)) continue
    return ms / 1000
  }
  return undefined
}

const isActive = (g: PobGem): boolean => g.enabled && !(g.skillId ?? '').startsWith('Support')
const isSupport = (g: PobGem): boolean => g.enabled && (g.skillId ?? '').startsWith('Support')

/** The gem's own level with its corruption, before the build's bonuses (PoB CalcSetup.lua:2486). */
const baseLevel = (g: PobGem): number => Math.max(1, (g.level ?? 1) + (g.corruptLevel ?? 0))

/** Slams with a separate Aftershock part: PoB gives the hit estimated here `cannotCauseAftershock` (act_str.lua). */
const NO_AFTERSHOCK: ReadonlySet<string> = new Set(['Earthquake'])

/** Every socket group's skill, as a mini-calc input or the reason it is not estimated. */
export function buildSkillInputs(snap: PobSnapshot, data: OffenceData): SkillInput[] {
  const live = liveWeaponSet(snap)
  const setOf = (activeSkillSet(snap)?.groups ?? []).map((g) => groupWeaponSet(g, live))
  // The weapons and the tree's weapon-set passives differ per set, so each set in use is read on its own.
  return [...new Set(setOf)]
    .flatMap((set) => skillInputsForSet(snap, data, set).filter((s) => setOf[s.group - 1] === set))
    .sort((a, b) => a.group - b.group)
    .map((s) => (treeIsStale(snap, data) ? { ...s, input: null, reason: STALE_TREE_REASON, unread: [] } : s))
}

export const STALE_TREE_REASON = 'Not estimated: the code’s passive tree is not the one this site’s data covers.'

/** The tree check (`checkTreeVersion`'s rule) on a code: a declared mismatch, or any allocated id the data lacks. */
function treeIsStale(snap: PobSnapshot, data: OffenceData): boolean {
  const spec = activeSpec(snap)
  if (declaredTreeDiffers(passiveTreeNameOf(spec?.treeVersion), data.treeName)) return true
  const split = splitTree(snap, spec)
  return [...split.main, ...split.weaponSet1, ...split.weaponSet2, ...split.weaponSet3].some((id) => !data.treeNodes[String(id)])
}

function skillInputsForSet(snap: PobSnapshot, data: OffenceData, weaponSet: 1 | 2 | 3): SkillInput[] {
  const itemSet = activeItemSet(snap)
  const itemById = new Map(snap.items.items.map((it) => [it.id, it]))
  const slotItem = (name: string) => {
    const id = itemSet?.slots.find((s) => s.name === name)?.itemId ?? 0
    return id > 0 ? itemById.get(id) : undefined
  }
  const weaponSlot = weaponSetSlotName('Weapon 1', weaponSet)
  const mainHand = slotItem(weaponSlot)

  const unreadShared: string[] = []
  const w = mainHand ? readWeapon(mainHand.raw, data.bases, unreadShared) : { weapon: null, rest: [] as Mod[], reason: 'no weapon' }

  const lines: string[] = []
  // The off-hand: a quiver or shield is read like any other item. A second weapon of the main hand's type is read as a
  // weapon, its other lines applying like any item's. A weapon of another type is reported, not applied: the data
  // doesn't say which skills can use both.
  const offHand = slotItem(weaponSetSlotName('Weapon 2', weaponSet))
  const offType = offHand ? findBase(offHand.raw, data.bases)?.type : undefined
  const second = offHand && w.weapon && offType === w.weapon.type ? readWeapon(offHand.raw, data.bases, unreadShared) : null
  if (offHand && !second) {
    if (findBase(offHand.raw, data.bases)?.weapon) {
      for (const line of itemLines(offHand.raw)) if (parseModLine(line)?.length !== 0) unreadShared.push(line)
    } else lines.push(...itemLines(offHand.raw))
  }
  for (const slot of itemSet?.slots ?? []) {
    if (!slot.itemId || slot.name === weaponSlot || /^Weapon|Flask|Charm/.test(slot.name)) continue
    const it = itemById.get(slot.itemId)
    if (it) lines.push(...itemLines(it.raw))
  }
  const spec = activeSpec(snap)
  const split = splitTree(snap, spec)
  const live = new Set([...split.main, ...split[`weaponSet${weaponSet}`]].sort((a, b) => a - b))
  const { className, ascendClassName } = snap.build
  // Some passives give a class or ascendancy other stats. PoB switches for the class first, then the ascendancy.
  const nodeLines = (node: OffenceData['treeNodes'][string] | undefined): string[] => joinWrapped(node?.v?.[className ?? ''] ?? node?.v?.[ascendClassName ?? ''] ?? node?.s ?? [])
  for (const id of live) lines.push(...nodeLines(data.treeNodes[String(id)]))
  for (const socket of spec?.sockets ?? []) {
    const it = socket.itemId > 0 && live.has(socket.nodeId) ? itemById.get(socket.itemId) : undefined
    if (it) lines.push(...itemLines(it.raw))
  }

  // "Allocates <notable>" (an amulet enchant) grants that passive's lines.
  const byName = new Map<string, string[]>()
  for (const n of Object.values(data.treeNodes)) if (n.n && n.s?.length && !byName.has(n.n)) byName.set(n.n, nodeLines(n))
  for (const line of [...lines]) {
    const a = /^Allocates (.+)$/.exec(line)
    if (a) lines.push(...(byName.get(a[1]!) ?? []))
  }

  // Mageblood: each duplicate Legacy raises every Legacy's effect (PoB CalcPerform `MagesLegacyEffect`, rounded down).
  const legacies = lines.filter((l) => /^legacy of /i.test(l)).map((l) => l.toLowerCase())
  const perDuplicate = lines.reduce((a, l) => a + Number(/^all mage's legacies have (\d+)% increased effect per duplicate/i.exec(l)?.[1] ?? 0), 0)
  const legacyEffect = 1 + ((legacies.length - new Set(legacies).size) * perDuplicate) / 100

  const appliedLegacies = new Set<string>()

  const global: Mod[] = [...w.rest, ...(second?.rest ?? [])]
  const unread: string[] = [...unreadShared]
  for (const line of lines) {
    let mods = parseModLine(line)
    // "+2 to Level of all Shield Wall Skills": one skill, by a name the data knows. A kind of skill ("Projectile") wins
    // over a skill of the same name.
    const named = mods?.length ? null : /^\+(\d+) to Level of all (.+) Skills$/.exec(line)
    if (named && data.skillTypes[named[2]!]) mods = [{ kind: 'skillLevel', value: Number(named[1]), skill: named[2]!, text: line }]
    if (mods === null) unread.push(line)
    else if (/^legacy of /i.test(line)) {
      // Each Legacy applies once, by name: a duplicate only raises the effect.
      if (appliedLegacies.has(line.toLowerCase())) continue
      appliedLegacies.add(line.toLowerCase())
      for (const m of mods) global.push({ ...m, value: Math.floor(m.value * legacyEffect) })
    }
    else for (const m of mods) global.push(m.kind === 'add' && m.stat === 'added' ? { ...m, global: true } : m)
  }
  // Only attacks are estimated, so spell-skill levels never apply.
  const levelBonus = (name: string, melee: boolean, projectile: boolean, types: readonly string[] = []) =>
    global.filter((m) => m.kind === 'skillLevel' && m.scope !== 'spell' && (!m.skill || m.skill === name) && (!m.skillType || types.includes(m.skillType)) && (!m.melee || melee) && (!m.projectile || projectile)).reduce((a, m) => a + m.value, 0)

  const conds = configConditions(snap)
  const shield = offHand ? readShield(offHand.raw, data.bases) : null
  if (shield) conds.add('usingShield')
  const counters: Record<string, number> = { ...configCounters(snap), ...(shield ? { shieldArmour: shield.Armour, shieldEvasion: shield.Evasion, shieldArmourAndEvasion: shield.Armour + shield.Evasion } : {}) }
  const cfgInputs = activeConfigSet(snap)?.inputs ?? {}
  const conditionOn = (v: string): boolean => cfgInputs[`condition${v}`] === true
  const cfgSet = activeConfigSet(snap)
  const distance = [cfgSet?.inputs.enemyDistance, cfgSet?.placeholders.enemyDistance].find((v): v is number => typeof v === 'number' && Number.isFinite(v)) ?? DEFAULT_ENEMY_DISTANCE
  const inRange = global.filter((m) => m.within === undefined || distance <= m.within)
  global.splice(0, global.length, ...inRange)
  const gates: Gates = {
    on: conditionOn,
    counter: (v) => (v === 'Rage' ? counters.rage! : typeof cfgInputs[`multiplier${v}`] === 'number' ? (cfgInputs[`multiplier${v}`] as number) : 0),
    distance,
  }
  const qualityBonus = global.filter((m) => m.kind === 'quality').reduce((a, m) => a + m.value, 0)
  // PoB: the effect is whole Rage; a "% more Maximum Rage" can leave a fraction.
  const rage = Math.floor(counters.rage ?? 0)
  if (rage > 0) global.push({ kind: 'more', stat: 'damage', value: rage, scope: 'attack', text: `Rage: ${rage}` })
  const shockEffect = cfgInputs.conditionShockEffect
  const takenInc = conds.has('enemyShocked') && typeof shockEffect === 'number' ? shockEffect : 0
  // "while affected by Herald of X" is on when a Herald of X skill is enabled in a socket group.
  const heralds = activeSkillSet(snap)?.groups.filter((g) => g.enabled).flatMap((g) => g.gems.filter((x) => x.enabled).map((x) => x.nameSpec)) ?? []
  // PoB: martial weapon when a weapon base sits in either weapon slot.
  if (w.weapon || (offHand && findBase(offHand.raw, data.bases)?.weapon)) conds.add('martialWeapon')
  if (heralds.some((n) => /^Herald of /.test(n))) conds.add('herald')
  if (heralds.includes('Herald of Thunder')) conds.add('heraldThunder')
  if (heralds.includes('Herald of Ice')) conds.add('heraldIce')
  if (heralds.includes('Herald of Ash')) conds.add('heraldAsh')
  const enemy = enemyFromConfig(snap, data.defaultResist)
  const out: SkillInput[] = []
  const groups = activeSkillSet(snap)?.groups ?? []
  const exposure = enemyExposure(groups, data, cfgInputs.enemyIsBoss !== 'None')
  for (const t of ELEMENTS) enemy.resist[t] -= exposure
  groups.forEach((g, i) => {
    if (!g.enabled || !g.gems.some((x) => isActive(x) && data.exposure?.[x.nameSpec])) return
    for (const s of g.gems.filter(isSupport)) {
      if (data.supports.find((x) => x.name === s.nameSpec)?.effects.some((e) => e.stat === 'exposure_effect_+%')) unread.push(`${s.nameSpec} (group ${i + 1}): changes the exposure effect`)
    }
  })
  // PoB saves the main skill's accuracy; without it a hit is assumed to land, and the estimate says so.
  const accuracyOf = (offHandHit: boolean): number | undefined => {
    const rating = (offHandHit ? snap.playerStats.OffHandAccuracy : undefined) ?? snap.playerStats.MainHandAccuracy
    return rating === undefined ? undefined : accuracyAt(rating, distance)
  }
  // PoB applies a support's conditional "gain as extra damage" buff (Innervate, Blazing Critical, Ice Bite) from any
  // enabled socket group, not only the skill's own; the config's condition decides whether it is on.
  const buffUnread: string[] = []
  // A named buff applies once: the same support in several groups keeps its strongest copy.
  const buffBySupport = new Map<string, Mod[]>()
  const total = (ms: Mod[]) => ms.reduce((a, m) => a + m.value, 0)
  groups.forEach((g, gi) => {
    if (!g.enabled) return
    for (const sup of g.gems.filter(isSupport)) {
      const sr = data.supports.find((x) => x.name === sup.nameSpec)
      if (!sr) continue
      const gainOnly: SupportRow = { ...sr, unmapped: [], effects: sr.effects.map((e) => ({ ...e, mods: e.mods.filter((m) => m.conditional && /^DamageGainAs/.test(m.name)) })) }
      const mods = supportMods(gainOnly, buffUnread, gates).map((m) => ({ ...m, text: `${m.text} (from group ${gi + 1})` }))
      const prior = buffBySupport.get(sr.name)
      if (mods.length && (!prior || total(mods) > total(prior))) buffBySupport.set(sr.name, mods)
    }
  })
  const buffMods: Mod[] = [...buffBySupport.values()].flat()
  // Buffs another group grants to attacks: the gem's per-level value per stack × the code's Power Charges (PoB's
  // RemovablePowerCharge), the strongest copy once. Without the level data or the charge count it is named in the
  // estimate's unread lines, not guessed.
  const unsizedBuffs: { group: number; line: string }[] = []
  const attackBuffs = new Map<string, { group: number; mod: Mod }>()
  const charges = snap.playerStats.PowerCharges ?? (typeof cfgInputs.overridePowerCharges === 'number' ? cfgInputs.overridePowerCharges : undefined)
  groups.forEach((g, gi) => {
    if (!g.enabled) return
    for (const gem of g.gems.filter(isActive)) {
      const what = ATTACK_BUFFS[gem.nameSpec]
      if (!what || !what.on(cfgInputs, w.weapon?.type)) continue
      const buff = data.skillLevels[gem.nameSpec]?.buffStats
      if (!buff?.levels.length || !charges) {
        unsizedBuffs.push({ group: gi + 1, line: `${gem.nameSpec} (group ${gi + 1}): ${what.line}` })
        continue
      }
      const types = data.skillTypes[gem.nameSpec] ?? []
      const level = Math.min(buff.levels.length, Math.max(1, baseLevel(gem) + levelBonus(gem.nameSpec, types.includes('Melee'), types.includes('Projectile'))))
      const [min, max] = buff.levels[level - 1]!
      const mod: Mod = {
        kind: 'add', stat: 'added', value: min! * charges, max: max! * charges, dmg: what.dmg, global: true, scope: 'attack',
        text: `${gem.nameSpec} (group ${gi + 1}): Adds ${min! * charges} to ${max! * charges} ${what.dmg[0]!.toUpperCase()}${what.dmg.slice(1)} damage (level ${level}, ${charges} Power Charges)`,
      }
      const prior = attackBuffs.get(gem.nameSpec)
      if (!prior || (mod.value + (mod.max ?? 0)) > (prior.mod.value + (prior.mod.max ?? 0))) attackBuffs.set(gem.nameSpec, { group: gi + 1, mod })
    }
  })
  groups.forEach((g, i) => {
    if (!g.enabled) return
    const actives = g.gems.filter(isActive)
    const gem = actives[(g.mainActiveSkill ?? 1) - 1]
    if (!gem) return
    const sups = g.gems.filter(isSupport)
    const base: SkillInput = { group: i + 1, name: gem.nameSpec, supports: sups.map((s) => s.nameSpec), input: null, reason: null, unread: [], gemLevel: gem.level ?? 1 }
    const fail = (reason: string) => out.push({ ...base, reason })

    const row = data.skillLevels[gem.nameSpec]
    const hit = row?.hit
    const types = [...new Set([...(data.skillTypes[gem.nameSpec] ?? []), ...(hit ? [...hit.types, 'ThrowsTrap'] : [])])]
    if (!types.includes('Attack') || !row) return fail('Not estimated: only attack skills are estimated')
    const byShield = row.flags.includes('shieldAttack')
    if (byShield && !row.shield) return fail('Not estimated: another skill triggers this one')
    if (byShield && !shield) return fail('Not estimated: this skill needs a shield')
    if (!byShield && !w.weapon) return fail(`Not estimated: ${w.reason ?? 'no weapon'}`)
    const melee = types.includes('Melee')
    // A skill that consumes charges is paced by charge gain, not by attack speed.
    if (types.includes('ConsumesCharges')) return fail('Not estimated: this skill is paced by the charges it consumes')
    if (!row.levels.length) return fail('Not estimated: no level data for this skill')
    // PoB's `fakeHit` (Poison Trap): the trap leaves a cloud, and its hit exists only to size an ailment.
    if (hit?.flags.includes('fakeHit')) return fail('Not estimated: this trap has no hit damage')
    const level = Math.min(row.levels.length, Math.max(1, baseLevel(gem) + levelBonus(gem.nameSpec, melee, types.includes('Projectile'), types)))
    const [gemMultiplier, attackSpeedMultiplier, gemCooldown = 0, storedUses = 1, , additionalAttackTime] = row.levels[level - 1]!
    const baseMultiplier = hit ? hit.levels[Math.min(hit.levels.length, level) - 1]![0] : gemMultiplier
    const cooldown = hit ? 0 : gemCooldown
    // PoB takes these from the hit's flags, not its types (CalcActiveSkill.lua:643); the two differ for some traps and shield attacks.
    const projectile = hit ? hit.flags.includes('projectile') : types.includes('Projectile')
    const area = types.includes('Area') || (byShield && row.flags.includes('area'))
    const skill: PassSkill = {
      isAttack: true, isSpell: false, melee, area, projectile, types,
      baseMultiplier, attackSpeedMultiplier, castTime: row.castTime, extraAttackTime: (row.constants.find(([k]) => k === 'total_attack_time_+_ms')?.[1] ?? 0) / 1000, conversion: conversionOf(hit?.constants ?? row.constants),
      ...((hit ?? row).alwaysHits ? { alwaysHits: true } : {}),
      ...(row.doubleHits ? { doubleHits: true } : {}),
      ...(NO_AFTERSHOCK.has(gem.nameSpec) ? { noAftershock: true } : {}),
    }
    if (additionalAttackTime) skill.additionalAttackTime = additionalAttackTime
    const ancestralCallInterval = ancestralCallOf(sups, data, types)
    if (ancestralCallInterval) skill.ancestralCallInterval = ancestralCallInterval
    const channelTime = byShield && row.flags.includes('channelRelease') ? row.constants.find(([k]) => k === 'base_minimum_channel_time_ms')?.[1] : undefined
    if (channelTime) skill.minHitTime = channelTime / 1000
    const typeSet = new Set(types)
    const supMods: Mod[] = []
    // A crossbow skill reloads (PoB CalcOffence: every crossbow skill but grenades; one bolt without ammunition data).
    if (!byShield && typeSet.has('CrossbowSkill') && !typeSet.has('Grenade')) {
      const ammo = row.ammo
      skill.crossbow = { bolts: ammo?.levels[Math.min(ammo.levels.length, level) - 1] ?? 1 }
      // PoB adds the ammunition's own reload modifier and its quality's into one stat (buildSkillInstanceStats).
      let reload = ammo?.reload ?? 0
      for (const [stat, per] of ammo?.quality ?? []) {
        const value = Math.trunc(per * ((gem.quality ?? 0) + qualityBonus))
        if (!value) continue
        if (stat === 'base_number_of_crossbow_bolts') supMods.push({ kind: 'base', stat: 'bolts', value, text: `${gem.nameSpec} quality: ${stat}` })
        else if (stat === 'active_skill_reload_speed_+%_final') reload += value
      }
      if (reload) supMods.push({ kind: 'more', stat: 'reloadSpeed', value: reload, text: `${gem.nameSpec}: ammunition reload speed` })
    }
    if (cooldown > 0) {
      let uses = storedUses
      for (const s of sups) {
        for (const u of data.supports.find((x) => x.name === s.nameSpec)?.unmapped ?? []) if (COOLDOWN_USE_STATS[u.stat]?.(typeSet)) uses += u.value
      }
      skill.cooldown = cooldown
      skill.cooldownUses = uses
    }
    const supUnread: string[] = []
    if (byShield && shield!.unstated) supUnread.push('Shield: no armour or evasion in the code, so the damage added for it is missing')
    const accuracy = accuracyOf(byShield)
    if (accuracy === undefined) supUnread.push('Accuracy: not in the code, so every hit is assumed to land')
    // PoB saves the cost of the main skill only.
    const lifeCost = i + 1 === snap.build.mainSocketGroup ? snap.playerStats.LifeCost : undefined
    const skillGates: Gates = lifeCost === undefined ? gates : { ...gates, lifeCost }
    supMods.push(...qualityMods(gem.nameSpec, row.quality ?? [], (gem.quality ?? 0) + qualityBonus, supUnread))
    for (const s of sups) {
      const sr = data.supports.find((x) => x.name === s.nameSpec)
      // Its own conditional gain buffs are applied once, from the group pass above.
      if (sr) supMods.push(...supportMods(sr, supUnread, skillGates, true))
      else supUnread.push(`${s.nameSpec}: not in the data`)
    }
    const dual = byShield ? null : second
    // The skill's own stats for when it has two weapons (PoB's `DualWielding` condition).
    const dualMods: Mod[] = []
    if (dual) {
      for (const [stat, value] of row.constants) {
        const what = /^active_skill_(attack_speed|damage)_\+%_final_while_dual_wielding$/.exec(stat)?.[1]
        if (what) dualMods.push({ kind: 'more', stat: what === 'damage' ? 'damage' : 'speed', value, text: `${gem.nameSpec}: ${stat}` })
      }
    }
    const mods = [...global, ...supMods, ...dualMods, ...buffMods, ...[...attackBuffs.values()].filter((b) => b.group !== i + 1).map((b) => b.mod)]
    // "Attacks with this weapon" lines count only for the hand that holds the weapon.
    const without = (other: readonly Mod[]) => mods.filter((m) => !(m.thisWeapon && other.includes(m)))
    const offAccuracy = dual ? accuracyOf(true) : undefined
    out.push({
      ...base,
      gemLevel: level,
      unread: [...unread, ...supUnread, ...unsizedBuffs.filter((b) => b.group !== i + 1).map((b) => b.line)],
      input: { weapon: byShield ? shieldWeapon(shield!, row.shield!, level) : w.weapon, skill, mods: byShield ? mods.filter((m) => !m.thisWeapon) : without(dual?.rest ?? []), ...(dual?.weapon ? { offHand: { weapon: dual.weapon, mods: without(w.rest), ...(offAccuracy === undefined ? {} : { accuracy: offAccuracy }) } } : {}), conds, counters, ...(accuracy === undefined ? {} : { accuracy }), enemy: { ...enemy, takenInc } },
    })
  })
  return out
}

