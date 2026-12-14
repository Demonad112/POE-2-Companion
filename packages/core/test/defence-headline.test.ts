/**
 * D1: the Defence tab's headline names what kills you first and your best ceiling, read from the code's max hits,
 * with the next hit, the gap to the effective health pool, and the note under the defence seal.
 */

import { describe, expect, it } from 'vitest'
import { defenceHeadline, defenceSealNote } from '../src/advice/defence-headline.js'
import type { DefenseSummary } from '../src/defense/index.js'

const res = (type: 'fire' | 'cold' | 'lightning' | 'chaos', value: number, max = 75) => ({
  type, value, max, overCap: Math.max(0, value - max), underCap: Math.max(0, max - value), capped: value >= max,
})
const hit = (type: DefenseSummary['maxHits'][number]['type'], value: number) => ({ type, value, isLowest: false, ratioToHighest: 1 })
const defense = {
  maxHits: [hit('cold', 22500), hit('physical', 5182), hit('fire', 18482), hit('chaos', 8003), hit('lightning', 19167)],
  resistances: [res('fire', 75), res('cold', 80, 80), res('lightning', 76, 76), res('chaos', 53)],
  effectiveHealthPool: 20452,
  lowestMaximumHit: 5182,
  lowestMaximumHitType: 'physical' as const,
}
const axis = { score: 0.84, grade: 'A' as const, range: null }

describe('defenceHeadline (D1)', () => {
  it('names the first hit that kills and the best ceiling, from the reference build', () => {
    const h = defenceHeadline(defense, axis)
    expect(h.text).toBe('A physical hit over 5,182 kills you. Your best ceiling, cold, is 22,500.')
    expect(h.weakest).toEqual({ type: 'physical', value: 5182 })
    expect(h.ceiling).toEqual({ type: 'cold', value: 22500 })
    expect(h.breaksAt).toEqual([{ type: 'physical', value: 5182 }, { type: 'chaos', value: 8003 }])
  })

  it('says what holds the next hit back only when its resistance is under the cap', () => {
    expect(defenceHeadline(defense, axis).next).toBe('Chaos is next at 8,003; its resistance is 22% under the cap.')
    const capped = { ...defense, resistances: [res('fire', 75), res('cold', 80, 80), res('lightning', 76, 76), res('chaos', 75)] }
    expect(defenceHeadline(capped, axis).next).toBe('Chaos is next at 8,003.')
  })

  it('sets the first hit against the effective health pool for one bar', () => {
    const h = defenceHeadline(defense, axis)
    expect(h.gap).toEqual({ hit: 5182, pool: 20452, type: 'physical', text: 'Your effective health pool is 20,452, 3.9 times the physical hit that kills you.' })
    expect(defenceHeadline({ ...defense, effectiveHealthPool: null }, axis).gap).toBeNull()
    expect(defenceHeadline({ ...defense, effectiveHealthPool: 5300 }, axis).gap?.text).toBe(
      'Your effective health pool is 5,300, about the size of the physical hit that kills you.',
    )
    expect(defenceHeadline({ ...defense, effectiveHealthPool: 2600 }, axis).gap?.text).toBe(
      'Your effective health pool is 2,600, smaller than the physical hit that kills you.',
    )
  })

  it("uses poe.ninja's reported lowest hit when it names the same type", () => {
    const h = defenceHeadline({ ...defense, lowestMaximumHit: 5100 }, axis)
    expect(h.weakest).toEqual({ type: 'physical', value: 5100 })
    expect(h.text).toBe('A physical hit over 5,100 kills you. Your best ceiling, cold, is 22,500.')
  })

  it('reads nothing when no hit size was reported, and no ceiling with one type', () => {
    const none = defenceHeadline({ ...defense, maxHits: [hit('fire', 0)], lowestMaximumHit: null, lowestMaximumHitType: null }, axis)
    expect(none.text).toBeNull()
    expect(none.weakest).toBeNull()
    expect(none.next).toBeNull()
    expect(none.gap).toBeNull()
    expect(none.breaksAt).toEqual([])
    const one = defenceHeadline({ ...defense, maxHits: [hit('physical', 5182)] }, axis)
    expect(one.text).toBe('A physical hit over 5,182 kills you.')
    expect(one.ceiling).toBeNull()
    expect(one.next).toBeNull()
  })
})

describe('defenceSealNote (D1)', () => {
  it('gives the score and where the next grade starts', () => {
    expect(defenceSealNote(axis)).toBe('84% of the rubric. S from 85%.')
    expect(defenceSealNote({ score: 0.3, grade: 'D', range: null })).toBe('30% of the rubric. C from 40%.')
    expect(defenceSealNote({ score: 0.9, grade: 'S', range: null })).toBe('90% of the rubric, the top grade.')
  })

  it('gives the range when part of the axis went ungraded, and nothing with no axis', () => {
    expect(defenceSealNote({ score: null, grade: null, range: { min: 0.5, max: 0.8, worst: 'C', best: 'A' } })).toBe(
      '50%–80% of the rubric; part of it went ungraded.',
    )
    expect(defenceSealNote(null)).toBeNull()
  })
})
