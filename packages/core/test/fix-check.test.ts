/**
 * F1: did the next import close the one resistance gap the player chose? The pair is the reference character and the
 * same payload with the cold figures moved, both run through the analyzer.
 */
import { describe, expect, it } from 'vitest'

import { analyzeCharacter } from '../src/analyze.js'
import { checkFix, fixElementOf, startFixCheck } from '../src/progress/fix-check.js'
import { mainWithReferenceDefence } from './helpers/main-build.js'

type Raw = { defensiveStats?: Record<string, number>; charModel?: { defensiveStats: Record<string, number> } }

async function withStats(stats: Record<string, number | undefined>) {
  const raw = structuredClone(mainWithReferenceDefence()) as Raw
  const target = (raw.charModel ?? raw).defensiveStats as Record<string, number>
  for (const [k, v] of Object.entries(stats)) {
    if (v === undefined) delete target[k]
    else target[k] = v
  }
  return analyzeCharacter(raw)
}

const hits = (n: number) => ({
  physicalMaximumHitTaken: n,
  fireMaximumHitTaken: n,
  coldMaximumHitTaken: n,
  lightningMaximumHitTaken: n,
  chaosMaximumHitTaken: n,
})

const before = await withStats({ coldResistance: 61, coldResistanceMax: 75, ...hits(5000) })
const check = startFixCheck(before, 'cold', 'first')!

const measure = async (stats: Record<string, number | undefined>, importId = 'second') =>
  checkFix(check, await withStats({ coldResistanceMax: 75, ...hits(5000), ...stats }), importId)

describe('fix check', () => {
  it('records the value, the cap and the largest hit the advice was based on', () => {
    expect(check).toEqual({ element: 'cold', importId: 'first', from: { value: 61, max: 75, largestHit: 5000 } })
  })

  it('says a gap closed', async () => {
    expect(await measure({ coldResistance: 75 })).toMatchObject({ status: 'closed', value: 75, max: 75, short: 0, largestHit: null })
  })

  it.each([
    ['closer', 70, 5],
    ['unchanged', 61, 14],
    ['worse', 50, 25],
  ] as const)('says %s', async (status, value, short) => {
    expect(await measure({ coldResistance: value })).toMatchObject({ status, value, short })
  })

  it('keeps a missing reading unknown', async () => {
    expect(await measure({ coldResistance: undefined })).toMatchObject({ status: 'unknown', value: null, short: null })
    expect(await measure({ coldResistance: 75, coldResistanceMax: undefined })).toMatchObject({ status: 'unknown', max: null })
  })

  it('measures nothing until something else is imported', async () => {
    expect(await measure({ coldResistance: 75 }, 'first')).toMatchObject({ status: 'waiting' })
  })

  it('shows a smaller largest hit beside a closed gap, and only when both were read', async () => {
    expect(await measure({ coldResistance: 75, ...hits(4000) })).toMatchObject({ status: 'closed', largestHit: { before: 5000, after: 4000 } })
    expect(await measure({ coldResistance: 75, ...hits(0) })).toMatchObject({ status: 'closed', largestHit: null })
  })

  it('cannot start from a figure the import did not report, or on a capped resistance', async () => {
    expect(startFixCheck(await withStats({ coldResistance: undefined }), 'cold', 'x')).toBeNull()
    expect(startFixCheck(await withStats({ coldResistance: 75, coldResistanceMax: 75 }), 'cold', 'x')).toBeNull()
  })

  it('reads the element from a finding that raises one elemental resistance', () => {
    const impact = (stat: string, delta: number) => ({ impact: { stat, delta, label: '', from: 0, to: delta, unit: 'percent' as const } })
    expect(fixElementOf(impact('coldResistance', 14))).toBe('cold')
    expect(fixElementOf(impact('chaosResistance', 14))).toBeNull()
    expect(fixElementOf(impact('coldResistance', -5))).toBeNull()
    expect(fixElementOf({ impact: null })).toBeNull()
  })
})
