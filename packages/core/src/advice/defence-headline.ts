/**
 * D1, the Defence tab's headline: what kills you first and your best ceiling, as one sentence-case line; the hit
 * that kills next; the gap between that first hit and the effective health pool; and the note under the defence
 * seal. Pure; every figure is the code's own (poe.ninja's max hits and pool, read as given), nothing is typed by the
 * web app.
 *
 * It leads with the smallest hit that kills, never with the pool (see the correctness rule in ../defense/index.ts):
 * the pool is shown only as the thing the first hit falls short of.
 */

import type { DamageType } from '../model/types.js'
import type { DefenseSummary } from '../defense/index.js'
import type { DefenceAxis } from '../score/defence-axis.js'
import { GEAR_SCORE } from '../thresholds.js'

export interface HeadlineHit {
  type: DamageType
  value: number
}

export interface DefenceHeadline {
  /** One or two short sentences, sentence case, each ending in a full stop. Null when no hit size was reported. */
  text: string | null
  /** The hit type that kills first, and the largest hit of it you survive. */
  weakest: HeadlineHit | null
  /** The hit type you survive best. Null when only one type was reported. */
  ceiling: HeadlineHit | null
  /** The two smallest hits that kill, smallest first: the "breaks at" figures. */
  breaksAt: HeadlineHit[]
  /** The hit that kills next, and what holds it back when its resistance is under the cap. Null when there is none. */
  next: string | null
  /**
   * The first hit that kills against the effective health pool, for one bar: `hit` fills it, `pool` is the pin.
   * Null when either is unknown.
   */
  gap: { hit: number; pool: number; type: DamageType; text: string } | null
  /** The short reason under the defence seal ("84% of the rubric. S from 85%."). Null when the axis is unknown. */
  sealNote: string | null
}

const num = (n: number) => Math.round(n).toLocaleString('en-US')
const pct = (n: number) => `${Math.round(n * 100)}%`
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "84% of the rubric. S from 85%.": the score, then the next grade up and where it starts. */
export function defenceSealNote(axis: Pick<DefenceAxis, 'score' | 'grade' | 'range'> | null): string | null {
  if (!axis) return null
  if (axis.score !== null && axis.grade) {
    const bands = GEAR_SCORE.grades
    const i = bands.findIndex((b) => b.grade === axis.grade)
    const up = i > 0 ? bands[i - 1] : axis.grade === 'D' ? bands.at(-1) : undefined
    return up ? `${pct(axis.score)} of the rubric. ${up.grade} from ${up.min}%.` : `${pct(axis.score)} of the rubric, the top grade.`
  }
  if (axis.range) return `${pct(axis.range.min)}–${pct(axis.range.max)} of the rubric; part of it went ungraded.`
  return null
}

function gapText(hit: number, pool: number, type: DamageType): string {
  const ratio = pool / hit
  if (ratio < 0.95) return `Your effective health pool is ${num(pool)}, smaller than the ${type} hit that kills you.`
  if (ratio < 1.05) return `Your effective health pool is ${num(pool)}, about the size of the ${type} hit that kills you.`
  const times = ratio < 10 ? ratio.toFixed(1) : num(ratio)
  return `Your effective health pool is ${num(pool)}, ${times} times the ${type} hit that kills you.`
}

export function defenceHeadline(
  defense: Pick<DefenseSummary, 'maxHits' | 'resistances' | 'effectiveHealthPool' | 'lowestMaximumHit' | 'lowestMaximumHitType'>,
  axis: Pick<DefenceAxis, 'score' | 'grade' | 'range'> | null,
): DefenceHeadline {
  const hits = defense.maxHits.filter((h) => h.value > 0).sort((a, b) => a.value - b.value)
  const first = hits[0]
  const last = hits.at(-1)
  // The same figure the Overview's "Largest hit" tile shows: poe.ninja's reported lowest when it names this type.
  const firstValue = first && defense.lowestMaximumHitType === first.type && defense.lowestMaximumHit ? defense.lowestMaximumHit : first?.value
  const weakest: HeadlineHit | null = first ? { type: first.type, value: firstValue! } : null
  const ceiling: HeadlineHit | null = last && hits.length > 1 && last.value > first!.value ? { type: last.type, value: last.value } : null
  const text = weakest
    ? `A ${weakest.type} hit over ${num(weakest.value)} kills you.${ceiling ? ` Your best ceiling, ${ceiling.type}, is ${num(ceiling.value)}.` : ''}`
    : null

  const second = hits[1]
  let next: string | null = null
  if (second) {
    const r = defense.resistances.find((x) => x.type === second.type)
    const short = r && r.value !== null && r.underCap !== null && r.underCap > 0 ? r.underCap : null
    next = short !== null ? `${cap(second.type)} is next at ${num(second.value)}; its resistance is ${short}% under the cap.` : `${cap(second.type)} is next at ${num(second.value)}.`
  }

  const pool = defense.effectiveHealthPool
  const gap = weakest && pool !== null && pool > 0 ? { hit: weakest.value, pool, type: weakest.type, text: gapText(weakest.value, pool, weakest.type) } : null

  return {
    text,
    weakest,
    ceiling,
    breaksAt: [weakest, ...hits.slice(1, 2).map((h) => ({ type: h.type, value: h.value }))].filter((h): h is HeadlineHit => h !== null),
    next,
    gap,
    sealNote: defenceSealNote(axis),
  }
}
