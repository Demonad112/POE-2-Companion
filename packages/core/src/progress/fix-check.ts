/**
 * One chosen resistance fix, measured again on a later import (F1). It reports what the two imports read and never says
 * which change caused the difference.
 */

import type { Analysis } from '../analyze.js'
import { lowestHit } from '../recommend/rank.js'
import type { Recommendation } from '../recommend/types.js'

export type FixElement = 'fire' | 'cold' | 'lightning'

export interface FixCheck {
  element: FixElement
  /** Tells the import the check started on from a later one; the caller decides what it is. */
  importId: string
  from: { value: number; max: number; largestHit: number | null }
}

export interface FixResult {
  /** `waiting`: still the starting import. `unknown`: this import did not report the value or the cap. */
  status: 'waiting' | 'unknown' | 'closed' | 'closer' | 'unchanged' | 'worse'
  value: number | null
  max: number | null
  /** Points still under the cap. Null when unknown. */
  short: number | null
  /** Set only when both imports read the largest hit survived and it got smaller. */
  largestHit: { before: number; after: number } | null
}

const ELEMENT_STAT = /^(fire|cold|lightning)Resistance$/

/** The element a finding asks to raise; null for every other finding. */
export function fixElementOf(rec: Pick<Recommendation, 'impact'>): FixElement | null {
  const element = rec.impact?.stat.match(ELEMENT_STAT)?.[1]
  return element && rec.impact!.delta > 0 ? (element as FixElement) : null
}

const read = (a: Pick<Analysis, 'defense' | 'keystones'>, element: FixElement) => {
  const r = a.defense.resistances.find((x) => x.type === element)
  return { value: r?.value ?? null, max: r?.max ?? null, largestHit: lowestHit(a.defense, a.keystones) }
}

/** Null when there is no gap to check: the value or cap is unknown, or it is already at the cap. */
export function startFixCheck(a: Pick<Analysis, 'defense' | 'keystones'>, element: FixElement, importId: string): FixCheck | null {
  const { value, max, largestHit } = read(a, element)
  return value === null || max === null || value >= max ? null : { element, importId, from: { value, max, largestHit } }
}

export function checkFix(check: FixCheck, a: Pick<Analysis, 'defense' | 'keystones'>, importId: string): FixResult {
  const { value, max, largestHit } = read(a, check.element)
  const short = value === null || max === null ? null : Math.max(0, max - value)
  const before = check.from.largestHit
  const smaller = before !== null && largestHit !== null && largestHit < before ? { before, after: largestHit } : null
  const result = { value, max, short, largestHit: null }
  if (importId === check.importId) return { ...result, status: 'waiting' }
  if (value === null || short === null) return { ...result, status: 'unknown' }
  const status = short === 0 ? 'closed' : value > check.from.value ? 'closer' : value < check.from.value ? 'worse' : 'unchanged'
  return { ...result, status, largestHit: smaller }
}
