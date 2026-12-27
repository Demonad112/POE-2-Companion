/**
 * CHAR-01: the Gear card's headline and body come from one resistance, flag only the spare points, and never
 * advise removing a line that is partly holding the cap.
 */

import { describe, expect, it } from 'vitest'
import { overCapFocus, type OverCapShare } from '../../src/advice/gear-review.js'
import type { StatSwap } from '../../src/advice/swaps.js'
import type { ResistanceState } from '../../src/defense/index.js'

type T = ResistanceState['type']
const res = (type: T, value: number | null, max: number | null, overCap: number | null): ResistanceState => ({
  type,
  value,
  max,
  overCap,
  underCap: value === null || max === null ? null : Math.max(0, max - value),
  capped: value === null || max === null ? null : value >= max,
})
const share = (type: T, overCap: number, lines: OverCapShare['lines'], other = 0): OverCapShare => ({ type, overCap, lines, other, sentence: '' })
const swap = (type: T, slotLabel: string, value: number): StatSwap =>
  ({
    slotId: 1,
    slotLabel,
    itemName: 'X',
    kind: 'over-cap',
    line: { modId: 'M', text: `+${value}% to ${type} Resistance`, statId: `base_${type}_damage_resistance_%`, value, wasted: value, affixKind: 'suffix' },
    candidates: [],
    cost: '',
    costKind: 'currency',
    sentence: `${slotLabel}: ${value}% ${type} resistance on this line is over the cap. It could be Y (of Z, tier 1) instead.`,
    plain: `${slotLabel}: ${value}% ${type} resistance on this line is over the cap. It could be Y instead.`,
  }) as StatSwap

describe('overCapFocus', () => {
  it('is null when nothing is over the cap: capped exactly, or under it', () => {
    expect(overCapFocus([], [], [res('fire', 75, 75, 0)])).toBeNull()
    expect(overCapFocus([], [], [res('fire', 60, 75, 0)])).toBeNull()
  })

  it('is null when the cap is unknown: waste is never measured against an assumed cap', () => {
    expect(overCapFocus([share('cold', 20, [{ slotLabel: 'Boots', amount: 20, value: 34 }])], [], [res('cold', 95, null, 20)])).toBeNull()
  })

  it('flags only the spare part of a line, and says to keep it when removing it leaves a deficit (20 over, 34 line → 14 short)', () => {
    const f = overCapFocus([share('lightning', 20, [{ slotLabel: 'Off Hand', amount: 20, value: 34 }])], [], [res('lightning', 75, 75, 20)])!
    expect(f.type).toBe('lightning')
    // C7: the line has to stay, so the headline doesn't call it wasted.
    expect(f.headline).toBe('20% over the lightning resistance cap')
    expect(f.headline).not.toMatch(/wasted/)
    expect(f.swap).toBeNull()
    expect(f.advice.basic).toMatch(/^Keep the Off Hand lightning resistance line\./)
    expect(f.advice.basic).toMatch(/14% under the cap/)
    expect(f.advice.basic).not.toMatch(/could be|replace|remove it/i)
    expect(f.advice.pro).toMatch(/20% over its 75% cap/)
    expect(f.advice.pro).toMatch(/34%/)
  })

  it('takes headline and body from the same resistance, even when a swap exists for another one', () => {
    const f = overCapFocus(
      [share('cold', 25, [{ slotLabel: 'Boots', amount: 25, value: 34 }]), share('lightning', 20, [{ slotLabel: 'Ring 1', amount: 20, value: 20 }])],
      [swap('lightning', 'Ring 1', 20)],
      [res('cold', 75, 75, 25), res('lightning', 75, 75, 20)],
    )!
    expect(f.type).toBe('cold')
    expect(f.headline).toMatch(/cold/)
    expect(`${f.advice.basic} ${f.advice.pro}`).not.toMatch(/lightning/i)
  })

  it('prefers the resistance it can act on when two are equally over, and reads the swap for that one', () => {
    const f = overCapFocus(
      [share('cold', 20, [{ slotLabel: 'Boots', amount: 20, value: 34 }]), share('lightning', 20, [{ slotLabel: 'Ring 1', amount: 20, value: 20 }])],
      [swap('lightning', 'Ring 1', 20)],
      [res('cold', 75, 75, 20), res('lightning', 75, 75, 20)],
    )!
    expect(f.type).toBe('lightning')
    expect(f.swap?.slotLabel).toBe('Ring 1')
    expect(f.advice.basic).toMatch(/^Ring 1: 20% lightning resistance/)
  })

  it('says a wholly spare line can go, and points away from items when no item line carries the waste', () => {
    const whole = overCapFocus([share('fire', 18, [{ slotLabel: 'Helmet', amount: 18, value: 18 }])], [], [res('fire', 75, 75, 18)])!
    expect(whole.advice.basic).toMatch(/Helmet fire resistance line is all spare/)
    const other = overCapFocus([share('fire', 18, [], 18)], [], [res('fire', 75, 75, 18)])!
    expect(other.advice.basic).toMatch(/passive tree, jewels, charms or buffs/)
  })
})
