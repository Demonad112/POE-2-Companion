/**
 * Your character beside a reference build (B6): the same normalized figures from two independent analyses, lined up.
 *
 * Read-only and honest about what can be compared. A figure a side did not report is `unavailable`, a figure its
 * source cannot carry at all is `unsupported`, and neither is ever read as zero. A difference (reference minus
 * personal) is given only where both sides mean the same thing: resistances are compared as the effective value
 * (what applies in game) in percentage points, and main-skill DPS only when both sides name the same skill and were
 * calculated the same way. Level is context, never an upgrade. Nothing here changes either analysis.
 *
 * `rankComparison` orders the rows for reading and `comparisonVerdict` says the biggest gap in one sentence (CHAR-3).
 */

import type { Analysis } from '../analyze.js'
import { headlineDps } from '../dps/index.js'
import type { DamageType, Provenance } from '../model/types.js'
import type { PobConfig } from '../pob/config.js'

export type ComparisonMetric =
  | 'level'
  | 'maxHit'
  | 'life'
  | 'energyShield'
  | 'armour'
  | 'evasion'
  | 'spiritTotal'
  | 'spiritUnreserved'
  | 'fire'
  | 'cold'
  | 'lightning'
  | 'chaos'
  | 'mainSkillDps'

/** `percent` values are resistance percentages; their differences are percentage points, never relative %. */
export type ComparisonUnit = 'level' | 'flat' | 'percent' | 'dps'

/**
 * - `available`: the side reported it (0 included).
 * - `unavailable`: the side's source can carry it but this character's data did not.
 * - `unsupported`: the side's source cannot carry it at all (e.g. unreserved Spirit without a Path of Building export).
 */
export type MetricAvailability = 'available' | 'unavailable' | 'unsupported'

export interface ComparedSide {
  value: number | null
  availability: MetricAvailability
  /** Where the figure came from. Null when there is no figure. */
  provenance: Provenance | null
  /** Context shown beside the value: the uncapped resistance, the skill name. Null when none. */
  context: string | null
}

/**
 * - `compared`: both sides mean the same thing; `delta` is reference minus personal.
 * - `context`: a difference is shown for information only, never as an upgrade (level).
 * - `missing`: at least one side has no figure.
 * - `notComparable`: both have figures, but they measure different things; `delta` is null and `reason` says why.
 */
export type DeltaStatus = 'compared' | 'context' | 'missing' | 'notComparable'

/**
 * `outcome`: what decides a fight (the largest hit you survive, resistances, damage). `source`: where it comes from
 * (life, energy shield, armour, evasion, Spirit). Two builds defend in different ways, so 0 against 18,000 armour is a
 * style and not a gap to close; sources rank after outcomes.
 */
export type ComparisonGroup = 'outcome' | 'source'

export interface ComparisonRow {
  metric: ComparisonMetric
  group: ComparisonGroup
  label: string
  unit: ComparisonUnit
  personal: ComparedSide
  reference: ComparedSide
  /** Reference minus personal. Null unless `status` is `compared` or `context`. */
  delta: number | null
  status: DeltaStatus
  /** Why the difference is withheld or qualified, in plain words. Null when nothing needs saying. */
  reason: string | null
  /** How far apart the sides are, 0 (even) to 1, comparable across rows. Null unless `status` is `compared`. */
  gap: number | null
  /** Both bars on the row's one scale, 0-100 (CHAR-4). Null unless `status` is `compared`. */
  bars: { personal: number; reference: number } | null
}

/** The parts of an analysis a comparison reads. */
export type ComparableAnalysis = Pick<Analysis, 'identity' | 'source' | 'defense' | 'dps' | 'pobStats' | 'pobConfig' | 'engine'>

const RES_LABEL: Record<Exclude<DamageType, 'physical'>, string> = {
  fire: 'Fire resistance',
  cold: 'Cold resistance',
  lightning: 'Lightning resistance',
  chaos: 'Chaos resistance',
}

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function sourceProvenance(a: ComparableAnalysis): Provenance {
  return a.source === 'pob-export' ? 'pob-export' : 'ninja'
}

function side(value: number | null | undefined, provenance: Provenance, context: string | null = null): ComparedSide {
  return finite(value)
    ? { value, availability: 'available', provenance, context }
    : { value: null, availability: 'unavailable', provenance: null, context }
}

const UNSUPPORTED: ComparedSide = { value: null, availability: 'unsupported', provenance: null, context: null }

/**
 * A figure's gap is its share of the larger side. A resistance's is in the damage it lets through, so 60% against 75%
 * (40 taken against 25) outranks -10% against 5% (110 against 95).
 */
function gapOf(unit: ComparisonUnit, a: number, b: number): number {
  if (unit !== 'percent' && a * b < 0) return 1
  const [x, y] = unit === 'percent' ? [Math.max(0, 100 - a), Math.max(0, 100 - b)] : [Math.abs(a), Math.abs(b)]
  const top = Math.max(x, y)
  return top > 0 ? 1 - Math.min(x, y) / top : 0
}

function barsOf(unit: ComparisonUnit, a: number, b: number): { personal: number; reference: number } {
  const top = unit === 'percent' ? 100 : Math.max(a, b)
  const width = (v: number) => (top > 0 ? Math.min(100, Math.max(0, (v / top) * 100)) : 0)
  return { personal: width(a), reference: width(b) }
}

function row(
  metric: ComparisonMetric,
  label: string,
  unit: ComparisonUnit,
  personal: ComparedSide,
  reference: ComparedSide,
  opts: { group?: ComparisonGroup; context?: boolean; notComparable?: string | null; reason?: string | null } = {},
): ComparisonRow {
  const base = { metric, group: opts.group ?? 'source', label, unit, personal, reference, delta: null, reason: null, gap: null, bars: null }
  if (personal.value === null || reference.value === null) return { ...base, status: 'missing' }
  if (opts.notComparable) return { ...base, status: 'notComparable', reason: opts.notComparable }
  const compared = !opts.context
  return {
    ...base,
    delta: reference.value - personal.value,
    status: compared ? 'compared' : 'context',
    reason: opts.reason ?? null,
    gap: compared ? gapOf(unit, personal.value, reference.value) : null,
    bars: compared ? barsOf(unit, personal.value, reference.value) : null,
  }
}

function maxHitSide(a: ComparableAnalysis): ComparedSide {
  const { lowestMaximumHit: hit, lowestMaximumHitType: type } = a.defense
  return side(finite(hit) && hit > 0 ? Math.round(hit) : null, sourceProvenance(a), type)
}

function spiritSides(a: ComparableAnalysis): { total: ComparedSide; unreserved: ComparedSide } {
  const stats = a.pobStats
  const totalFromCode = stats && finite(stats.Spirit) ? stats.Spirit : null
  const total = totalFromCode !== null ? side(totalFromCode, 'pob-export') : side(a.defense.spirit, sourceProvenance(a))
  // Only a Path of Building export carries the reserved/unreserved split.
  const unreserved = stats ? side(stats.SpiritUnreserved, 'pob-export') : UNSUPPORTED
  return { total, unreserved }
}

function resistanceRow(type: Exclude<DamageType, 'physical'>, p: ComparableAnalysis, r: ComparableAnalysis): ComparisonRow {
  const read = (a: ComparableAnalysis): { side: ComparedSide; max: number | null } => {
    const state = a.defense.resistances.find((x) => x.type === type)
    const value = state?.value ?? null
    const over = state?.overCap ?? null
    const uncapped = finite(value) && finite(over) && over > 0 ? value + over : null
    return {
      side: side(value, sourceProvenance(a), uncapped !== null ? `${uncapped}% uncapped` : null),
      max: state?.max ?? null,
    }
  }
  const mine = read(p)
  const theirs = read(r)
  const reason =
    finite(mine.max) && finite(theirs.max) && mine.max !== theirs.max
      ? `Maximum differs (${mine.max}% vs ${theirs.max}%).`
      : null
  return row(type, RES_LABEL[type], 'percent', mine.side, theirs.side, { group: 'outcome', reason })
}

const differ = (a: string | null | undefined, b: string | null | undefined): boolean => !!a && !!b && a !== b

/** Why two sides' settings don't let their damage be compared, or null when they match. */
function settingsGap(a: PobConfig | null | undefined, b: PobConfig | null | undefined): string | null {
  const pc = dpsConfigSignature(a)
  const rc = dpsConfigSignature(b)
  const x = a?.settings
  const y = b?.settings
  if (pc === null || rc === null || !x || !y) return 'Calculation settings are unknown for one side, so the damage is not comparable.'
  const names = [...new Set([...Object.keys(x), ...Object.keys(y)])]
  if (pc !== rc || names.some((k) => k in x && k in y && x[k] !== y[k])) return 'Calculated with different settings (enemy, buffs or conditions).'
  const oneSided = names.filter((k) => !(k in x && k in y))
  if (oneSided.some((k) => k.startsWith('enemy'))) return 'Only one side records an enemy setting, so the damage is not comparable.'
  return oneSided.length ? 'Calculated with different settings (enemy, buffs or conditions).' : null
}

/** The named settings that change a DPS figure, as one comparable string. Null when they are not known. */
export function dpsConfigSignature(config: PobConfig | null | undefined): string | null {
  if (!config) return null
  const conditions = [...config.conditionals, ...config.unlabelledConditionals].sort()
  const multipliers = config.multipliers.map((m) => `${m.name}=${m.value}`).sort()
  return JSON.stringify([config.versusBoss, config.boss, config.buffMode, conditions, multipliers])
}

function dpsRow(p: ComparableAnalysis, r: ComparableAnalysis): ComparisonRow {
  const read = (a: ComparableAnalysis): ComparedSide => {
    const s = a.dps.primary
    const shown = headlineDps(s)
    if (!s || !shown) return side(null, sourceProvenance(a), s?.name ?? null)
    // The figure the Overview and the Damage tab show (CHAR-6).
    return side(Math.round(shown.value), s.provenance, shown.includesDot ? `${s.name}, damage over time` : s.name)
  }
  const mine = read(p)
  const theirs = read(r)
  const ps = p.dps.primary
  const rs = r.dps.primary
  let notComparable: string | null = null
  if (ps && rs) {
    const pv = p.engine?.pobVersion ?? null
    const rv = r.engine?.pobVersion ?? null
    if (ps.name !== rs.name) notComparable = 'Different main skills, so the damage is not comparable.'
    else if (headlineDps(ps)?.includesDot !== headlineDps(rs)?.includesDot) notComparable = 'One side is damage over time and the other is hits.'
    else if (ps.provenance !== rs.provenance) notComparable = 'Calculated by different sources, so the damage is not comparable.'
    else if (differ(pv, rv) || differ(p.engine?.pinCommit, r.engine?.pinCommit)) notComparable = 'Calculated by different Path of Building versions.'
    else notComparable = settingsGap(p.pobConfig, r.pobConfig)
  }
  return row('mainSkillDps', 'Main skill DPS', 'dps', mine, theirs, { group: 'outcome', notComparable })
}

/**
 * Line up two analyses. Pure: neither analysis is changed or normalized. Rows come in a fixed order: level, the
 * outcomes, then the sources. `rankComparison` orders them for reading.
 */
export function buildComparison(personal: ComparableAnalysis, reference: ComparableAnalysis): ComparisonRow[] {
  const ps = spiritSides(personal)
  const rs = spiritSides(reference)
  const pool = (metric: 'life' | 'energyShield' | 'armour' | 'evasion', label: string) =>
    row(metric, label, 'flat', side(personal.defense[metric], sourceProvenance(personal)), side(reference.defense[metric], sourceProvenance(reference)))
  return [
    row('level', 'Character level', 'level', side(personal.identity.level, sourceProvenance(personal)), side(reference.identity.level, sourceProvenance(reference)), {
      context: true,
      reason: 'Context, not an upgrade.',
    }),
    row('maxHit', 'Largest hit survived', 'flat', maxHitSide(personal), maxHitSide(reference), { group: 'outcome' }),
    resistanceRow('fire', personal, reference),
    resistanceRow('cold', personal, reference),
    resistanceRow('lightning', personal, reference),
    resistanceRow('chaos', personal, reference),
    dpsRow(personal, reference),
    pool('life', 'Life'),
    pool('energyShield', 'Energy shield'),
    pool('armour', 'Armour'),
    pool('evasion', 'Evasion'),
    row('spiritTotal', 'Spirit (total)', 'flat', ps.total, rs.total),
    row('spiritUnreserved', 'Spirit (unreserved)', 'flat', ps.unreserved, rs.unreserved),
  ]
}

/** Outcomes before sources, each biggest gap first, then even rows, then rows with nothing to rank. Level is last. */
export function rankComparison(rows: readonly ComparisonRow[]): ComparisonRow[] {
  const key = (r: ComparisonRow) => (r.metric === 'level' ? 2 : r.group === 'source' ? 1 : 0)
  return [...rows].sort((a, b) => key(a) - key(b) || (b.gap ?? -1) - (a.gap ?? -1))
}

export interface ComparisonVerdict {
  /** The row the sentence names; null when it names none. */
  metric: ComparisonMetric | null
  text: string
  /** What the build leads on most, when the biggest gap is in the player's favour. */
  detail: string | null
}

/** The biggest gap in one sentence. It names an outcome when any differs, so it agrees with the first ranked row. */
export function comparisonVerdict(rows: readonly ComparisonRow[]): ComparisonVerdict {
  const ranked = rankComparison(rows).filter((r) => r.status === 'compared')
  if (!ranked.length) return { metric: null, text: 'There is no figure both sides report.', detail: null }
  const apart = ranked.filter((r) => r.delta !== 0)
  const top = apart[0]
  if (!top) return { metric: null, text: 'Even on every figure both sides report.', detail: null }
  const said = (r: ComparisonRow, s: ComparedSide) => `${Math.round(s.value ?? 0).toLocaleString('en-US')}${r.unit === 'percent' ? '%' : ''}`
  const name = (r: ComparisonRow) => r.label.charAt(0).toLowerCase() + r.label.slice(1)
  const yours = `you have ${said(top, top.personal)}`
  const build = `the build has ${said(top, top.reference)}`
  const behind = (top.delta ?? 0) > 0
  const lead = behind ? null : apart.find((r) => (r.delta ?? 0) > 0)
  const [first, second] = behind ? [build, yours] : [yours, build]
  return {
    metric: top.metric,
    text: `Biggest gap: ${name(top)}. ${first.charAt(0).toUpperCase()}${first.slice(1)}, ${second}.`,
    detail: lead ? `The build leads most on ${name(lead)}: ${said(lead, lead.reference)} against your ${said(lead, lead.personal)}.` : null,
  }
}
