/**
 * B1: the verdict plate's one line is the weakest axis's top finding, read from the axes (no web copy), and each grade
 * seal's short note comes from the same axes.
 */

import { describe, expect, it } from 'vitest'
import { sealNotes, verdict, weakestAxis, type VerdictInput } from '../src/advice/verdict.js'
import type { DefenseSummary } from '../src/defense/index.js'

const res = (type: 'fire' | 'cold' | 'lightning' | 'chaos', value: number, max = 75) => ({
  type, value, max, overCap: Math.max(0, value - max), underCap: Math.max(0, max - value), capped: value >= max,
})
const hit = (type: DefenseSummary['maxHits'][number]['type'], value: number) => ({ type, value, isLowest: false, ratioToHighest: 1 })
const defense: VerdictInput['defense'] = {
  maxHits: [hit('physical', 5182), hit('chaos', 8003), hit('cold', 22500)],
  resistances: [res('fire', 75), res('cold', 80, 80), res('lightning', 76, 76), res('chaos', 53)],
}
const weakHit = { kind: 'weak-hit' as const, type: 'physical' as const, text: 'Survive bigger physical hits: your largest is 5,182. Add life, energy shield or armour.' }
const chaosGap = { kind: 'chaos-gap' as const, type: 'chaos' as const, text: 'Raise chaos resistance by 22% to reach 75%. Until then you take 88% more chaos damage.' }
const def = (score: number, grade: 'S' | 'A' | 'B' | 'C' | 'D', tips = [weakHit, chaosGap]) => ({ score, grade, range: null, tips, sentence: tips[0]?.text ?? 'No big gaps.' })
const swap = {
  slotLabel: 'Body Armour',
  kind: 'over-cap' as const,
  line: { modId: 'm', text: '+43% to Lightning Resistance', statId: 'base_lightning_damage_resistance_%', value: 43, wasted: 43, affixKind: 'suffix' as const },
  candidates: [{ text: '+(24-27)% to Chaos Resistance', modId: 'c' }] as never,
}
const gear = (score: number, grade: 'S' | 'A' | 'B' | 'C' | 'D', swaps = [swap]) => ({
  axis: { score, grade, graded: 7, total: 9 },
  swaps,
  report: { slots: [{ slotLabel: 'Gloves', grade: 'C' as const, score: 50 }, { slotLabel: 'Helmet', grade: 'A' as const, score: 80 }] },
})
const damage = (score: number, grade: 'S' | 'A' | 'B' | 'C' | 'D', ttk = 0.2) => ({
  score, grade, rows: [{ tier: 1, areaLevel: 65, life: 1, ttk: 0.05, score: 100, grade: 'S' as const }, { tier: 16, areaLevel: 82, life: 1, ttk, score, grade }],
  sentence: `A base rare at tier 16 dies in ${ttk} s at 420,111 damage per second.`,
})

describe('verdict (B1)', () => {
  it.each([['Gloves', 'Your gloves waste 43%'], ['Boots', 'Your boots waste 43%'], ['Ring 1', 'Your ring 1 wastes 43%']])('agrees with the slot name: %s', (slotLabel, text) => {
    const v = verdict({ defence: def(0.84, 'A'), defense, gear: gear(68, 'B', [{ ...swap, slotLabel }]), damage: damage(88, 'A') })
    expect(v!.text).toContain(text)
  })

  it('names the weakest axis by grade: gear B under defence A and damage A', () => {
    const v = verdict({ defence: def(0.84, 'A'), defense, gear: gear(68, 'B'), damage: damage(88, 'A') })
    expect(v).toEqual({ axis: 'gear', text: 'Your body armour wastes 43% lightning resistance over the cap.', detail: 'Recraft that line as +(24-27)% to Chaos Resistance.' })
  })

  it('reads a weak hit as what kills you first, with the hit from the defence summary', () => {
    const v = verdict({ defence: def(0.5, 'C'), defense, gear: gear(68, 'B'), damage: damage(88, 'A') })
    expect(v).toEqual({ axis: 'defence', text: 'Physical hits kill you first, at 5,182.', detail: 'Add life, energy shield or armour.' })
  })

  it('reads a resistance gap with its shortfall', () => {
    const v = verdict({ defence: def(0.5, 'C', [chaosGap]), defense, gear: null, damage: null })
    expect(v.text).toBe('Chaos resistance is 22% under the cap.')
  })

  it('reads damage as the slowest kill', () => {
    const v = verdict({ defence: def(0.84, 'A'), defense, gear: null, damage: damage(30, 'D', 3.2) })
    expect(v).toMatchObject({ axis: 'damage', text: 'A tier 16 rare takes you 3.2 s to kill.', detail: null })
  })

  it('breaks a grade tie on the lower score, then defence before damage before gear', () => {
    expect(weakestAxis({ defence: def(0.72, 'A'), defense, gear: gear(71, 'A'), damage: damage(80, 'A') })).toBe('gear')
    expect(weakestAxis({ defence: def(0.7, 'A'), defense, gear: gear(70, 'A'), damage: damage(70, 'A') })).toBe('defence')
    expect(weakestAxis({ defence: null, defense, gear: gear(70, 'A'), damage: damage(70, 'A') })).toBe('damage')
  })

  it('counts a defence range at its worst grade', () => {
    const range = { score: null, grade: null, range: { min: 0.4, max: 1, worst: 'C' as const, best: 'S' as const }, tips: [], sentence: 'No big gaps.' }
    expect(verdict({ defence: range, defense, gear: gear(68, 'B'), damage: null })).toMatchObject({ axis: 'defence', text: 'No big gaps in your defences.' })
  })

  it('falls back to the lowest-graded item when gear has no swap, and to an honest line when nothing is graded', () => {
    expect(verdict({ defence: null, defense, gear: gear(50, 'C', []), damage: null }).text).toBe('Your weakest item is your gloves, at C.')
    expect(verdict({ defence: null, defense, gear: null, damage: null })).toEqual({ axis: null, text: 'Not enough in this code to grade the build.', detail: null })
  })

  it('never reads a very fast kill as 0.0 s', () => {
    expect(verdict({ defence: def(0.84, 'A'), defense, gear: null, damage: damage(30, 'D', 0.03) }).text).toBe('A tier 16 rare takes you under 0.1 s to kill.')
    expect(sealNotes({ defence: null, gear: null, damage: damage(100, 'S', 0.03) }).damage).toBe('A rare dies in under 0.1 s')
    expect(sealNotes({ defence: null, gear: null, damage: damage(70, 'B', 0.406) }).damage).toBe('A rare dies in 0.41 s')
  })

  it('skips an ungraded gear axis', () => {
    const ungraded = { ...gear(0, 'D'), axis: { score: null, grade: null, graded: 0, total: 9 } }
    expect(weakestAxis({ defence: def(0.84, 'A'), defense, gear: ungraded, damage: null })).toBe('defence')
  })
})

describe('sealNotes (B2)', () => {
  it('gives one short note per graded axis', () => {
    expect(sealNotes({ defence: { score: 0.84, range: null }, gear: gear(68, 'B'), damage: damage(88, 'A') })).toEqual({
      defence: '84% of the rubric',
      gear: '7 of 9 items graded',
      damage: 'A rare dies in 0.20 s',
    })
  })

  it('shows a defence range and leaves ungraded axes empty', () => {
    expect(sealNotes({ defence: { score: null, range: { min: 0.4, max: 1 } as never }, gear: { axis: { graded: 0, total: 9, grade: null } }, damage: null })).toEqual({
      defence: '40%–100% of the rubric',
      gear: null,
      damage: null,
    })
  })
})
