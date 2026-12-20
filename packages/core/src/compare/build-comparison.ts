/**
 * Your character beside a reference build (B6): the same normalized figures from two independent analyses, lined up.
 *
 * Read-only and honest about what can be compared. A figure a side did not report is `unavailable`, a figure its
 * source cannot carry at all is `unsupported`, and neither is ever read as zero. A difference (reference minus
 * personal) is given only where both sides mean the same thing: resistances are compared as the effective value
 * (what applies in game) in percentage points, and main-skill DPS only when both sides name the same skill and were
 * calculated the same way. Level is context, never an upgrade. Nothing here changes either analysis.
 */

import type { Analysis } from '../analyze.js'
import type { DamageType, Provenance } from '../model/types.js'
import type { PobConfig } from '../pob/config.js'

export type ComparisonMetric =
  | 'level'
  | 'life'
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

export interface ComparisonRow {
  metric: ComparisonMetric
  label: string
  unit: ComparisonUnit
  personal: ComparedSide
  reference: ComparedSide
  /** Reference minus personal. Null unless `status` is `compared` or `context`. */
  delta: number | null
  status: DeltaStatus
  /** Why the difference is withheld or qualified, in plain words. Null when nothing needs saying. */
  reason: string | null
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

function row(
  metric: ComparisonMetric,
  label: string,
  unit: ComparisonUnit,
  personal: ComparedSide,
  reference: ComparedSide,
  opts: { context?: boolean; notComparable?: string | null; reason?: string | null } = {},
): ComparisonRow {
  if (personal.value === null || reference.value === null) {
    return { metric, label, unit, personal, reference, delta: null, status: 'missing', reason: null }
  }
  if (opts.notComparable) {
    return { metric, label, unit, personal, reference, delta: null, status: 'notComparable', reason: opts.notComparable }
  }
  return {
    metric,
    label,
    unit,
    personal,
    reference,
    delta: reference.value - personal.value,
    status: opts.context ? 'context' : 'compared',
    reason: opts.reason ?? null,
  }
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
  return row(type, RES_LABEL[type], 'percent', mine.side, theirs.side, { reason })
}

/** The calculation settings that change a DPS figure, as one comparable string. Null when they are not known. */
export function dpsConfigSignature(config: PobConfig | null | undefined): string | null {
  if (!config) return null
  const conditions = [...config.conditionals, ...config.unlabelledConditionals].sort()
  const multipliers = config.multipliers.map((m) => `${m.name}=${m.value}`).sort()
  return JSON.stringify([config.versusBoss, config.boss, config.buffMode, conditions, multipliers])
}

function dpsRow(p: ComparableAnalysis, r: ComparableAnalysis): ComparisonRow {
  const read = (a: ComparableAnalysis): ComparedSide => {
    const s = a.dps.primary
    return s ? side(s.totalDps, s.provenance, s.name) : side(null, sourceProvenance(a))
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
    else if (ps.provenance !== rs.provenance) notComparable = 'Calculated by different sources, so the damage is not comparable.'
    else if (pv !== null && rv !== null && pv !== rv) notComparable = 'Calculated by different Path of Building versions.'
    else {
      const pc = dpsConfigSignature(p.pobConfig)
      const rc = dpsConfigSignature(r.pobConfig)
      if (pc === null || rc === null) notComparable = 'Calculation settings are unknown for one side, so the damage is not comparable.'
      else if (pc !== rc) notComparable = 'Calculated with different settings (enemy, buffs or conditions).'
    }
  }
  return row('mainSkillDps', 'Main skill DPS', 'dps', mine, theirs, { notComparable })
}

/**
 * Line up two analyses. Pure: neither analysis is changed or normalized. Rows come in a fixed order: level, life,
 * Spirit (total, then unreserved), the four resistances, main-skill DPS.
 */
export function buildComparison(personal: ComparableAnalysis, reference: ComparableAnalysis): ComparisonRow[] {
  const ps = spiritSides(personal)
  const rs = spiritSides(reference)
  return [
    row('level', 'Character level', 'level', side(personal.identity.level, sourceProvenance(personal)), side(reference.identity.level, sourceProvenance(reference)), {
      context: true,
      reason: 'Context, not an upgrade.',
    }),
    row('life', 'Life', 'flat', side(personal.defense.life, sourceProvenance(personal)), side(reference.defense.life, sourceProvenance(reference))),
    row('spiritTotal', 'Spirit (total)', 'flat', ps.total, rs.total),
    row('spiritUnreserved', 'Spirit (unreserved)', 'flat', ps.unreserved, rs.unreserved),
    resistanceRow('fire', personal, reference),
    resistanceRow('cold', personal, reference),
    resistanceRow('lightning', personal, reference),
    resistanceRow('chaos', personal, reference),
    dpsRow(personal, reference),
  ]
}
