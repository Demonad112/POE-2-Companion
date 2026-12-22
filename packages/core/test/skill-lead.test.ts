/** C1: the Damage tab's primary-skill lead reads the split and the damage axis in plain words. */

import { describe, expect, it } from 'vitest'
import { killLine, splitLead } from '../src/dps/skill-lead.js'

const split = (p: Partial<Record<'physical' | 'fire' | 'cold' | 'lightning' | 'chaos', number>>) =>
  Object.entries(p).map(([type, percent]) => ({ type, percent })) as never

describe('splitLead (C1)', () => {
  it('names the main type, a heavy second share and the small types', () => {
    expect(splitLead(split({ physical: 5.3, fire: 5, cold: 35.3, lightning: 54.4 }))).toEqual({
      lead: 'Mostly lightning, with a heavy cold share.',
      minor: 'Physical and fire are 5% each.',
    })
  })

  it('lists small types with their own figures when they differ', () => {
    expect(splitLead(split({ physical: 3, chaos: 7.5, cold: 89.5 }))).toEqual({ lead: 'Mostly cold.', minor: 'Physical 3% and chaos 7.5%.' })
  })

  it('reads a near-single type as all of it, and an even mix as mainly', () => {
    expect(splitLead(split({ fire: 97, cold: 3 })).lead).toBe('All fire.')
    expect(splitLead(split({ fire: 40, cold: 15, lightning: 45 }))).toEqual({ lead: 'Mainly lightning, with a heavy fire share.', minor: null })
    expect(splitLead(split({ fire: 60, cold: 12, chaos: 28 })).lead).toBe('Mostly fire, with a heavy chaos share.')
    expect(splitLead(split({ fire: 80, cold: 12, chaos: 8 }))).toEqual({ lead: 'Mostly fire, with some cold.', minor: 'Chaos is 8%.' })
  })

  it('says nothing for an empty split', () => {
    expect(splitLead([])).toEqual({ lead: null, minor: null })
  })
})

describe('killLine (C1)', () => {
  const row = (tier: number, ttk: number, score: number) => ({ tier, areaLevel: 64 + tier, life: 1, ttk, score, grade: 'A' as const })
  it('reads the hardest tier, never as 0.0 s', () => {
    expect(killLine({ rows: [row(1, 0.05, 100), row(16, 0.24, 82)] })).toBe('A tier 16 rare dies in 0.24 s.')
    expect(killLine({ rows: [row(16, 0.03, 100)] })).toBe('A tier 16 rare dies in under 0.1 s.')
    expect(killLine({ rows: [row(16, 14.2, 0)] })).toBe('A tier 16 rare dies in 14 s.')
    expect(killLine(null)).toBeNull()
  })
})
