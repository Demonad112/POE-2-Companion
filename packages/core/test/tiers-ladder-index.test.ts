import { describe, expect, it } from 'vitest'
import { ModTiers, type ModTierData } from '../src/gear/tiers'

// #233: scanning every mod once per affix group froze the example build.
describe('ModTiers.ladder', () => {
  const mod = (g: string, lvl: number) => ({ g, t: 'p' as const, lvl, spawn: [['ring', 1]] as [string, number][], stats: [['s', 1, 2]] as [string, number, number][] })

  it('walks the whole mod table once, however many groups are asked for', () => {
    let scans = 0
    const mods = new Proxy({ a1: mod('a', 1), a2: mod('a', 5), b1: mod('b', 1), c1: mod('c', 1) }, { ownKeys: (t) => (scans++, Reflect.ownKeys(t)) })
    const tiers = new ModTiers({ mods, baseTags: {}, baseClass: {} } as unknown as ModTierData)
    expect(tiers.ladder('a', 'prefix', ['ring']).entries.map((e) => e.id)).toEqual(['a2', 'a1'])
    tiers.ladder('b', 'prefix', ['ring'])
    tiers.ladder('c', 'prefix', ['ring'])
    tiers.ladder('a', 'suffix', ['ring'])
    expect(scans).toBe(1)
  })
})
