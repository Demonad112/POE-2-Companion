/**
 * C2: the Gear card said "Keep the Boots fire resistance line" while a finding suggested recrafting that same line for
 * chaos. When a recraft finding takes a partly spare line, the card names that trade instead of saying keep it.
 */

import { describe, expect, it } from 'vitest'
import { overCapFocus, type OverCapShare } from '../src/advice/gear-review.js'
import type { ResistanceState } from '../src/defense/index.js'

const share: OverCapShare = { type: 'fire', overCap: 18, lines: [{ slotLabel: 'Boots', amount: 18, value: 38 }], other: 0, sentence: '' }
const fire = { type: 'fire', value: 75, max: 75, overCap: 18, underCap: 0, capped: true } as unknown as ResistanceState
const swap = {
  id: 'gear-swap-chaos',
  resistanceChanges: { fire: -38, chaos: 24 },
  evidence: [{ kind: 'item' as const, slotId: 4, slotLabel: 'Boots', itemName: 'Mire Tread', note: '' }],
}

describe('the Gear card and a recraft of the same line agree', () => {
  it('still says keep the line when no finding touches it', () => {
    expect(overCapFocus([share], [], [fire]).advice.basic).toMatch(/^Keep the Boots fire resistance line/)
  })

  it('names the trade when a finding recrafts that line', () => {
    const advice = overCapFocus([share], [], [fire], [swap])!.advice
    expect(advice.basic).not.toMatch(/Keep/)
    expect(advice.basic).toContain('chaos')
    expect(advice.basic).toContain('20% under the cap')
  })

  it('ignores a recraft on another item', () => {
    const ring = { ...swap, evidence: [{ ...swap.evidence[0]!, slotLabel: 'Ring 1' }] }
    expect(overCapFocus([share], [], [fire], [ring])!.advice.basic).toMatch(/^Keep the Boots/)
  })
})
