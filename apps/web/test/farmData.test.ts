import { describe, expect, it } from 'vitest'
import { farmData, validateFarmData, unverifiedCount, countByConfidence, findMod } from '@/data/farm'
import { farmingStrategies } from '@/data/strategies'

/** Not in 1.0's own tablet mod lists (poe2crafting's 1.0.0 game-data pages, CFNBoost's 1.0 tablet guide): removed, not just unsourced. */
const REMOVED_TABLET_MODS = [
  't-ovs-boss-mod', 't-ovs-hunted',
  't-item-quantity', 't-exp-artifact', 't-exp-remnant-effect', 't-del-progress',
]
/** Waystone danger mods with 1.0 tiers (poe2db, poe2craft, RankedBoost). The rest still carry 0.5.5 rolls until the Waystone rebuild (STATE 5). */
const WAYSTONE_1_0 = {
  'w-extra-fire': { affix: 'prefix', tiers: [[5, 9], [10, 14], [15, 19], [20, 24]] },
  'w-extra-cold': { affix: 'prefix', tiers: [[5, 9], [10, 14], [15, 19], [20, 24]] },
  'w-extra-lightning': { affix: 'prefix', tiers: [[5, 9], [10, 14], [15, 19], [20, 24]] },
  'w-extra-chaos': { affix: 'prefix', tiers: [[5, 9], [10, 14], [15, 19], [20, 24]] },
  'w-crit': { affix: 'prefix', tiers: [[80, 120], [140, 180], [200, 240], [260, 300]] },
  'w-less-recovery': { affix: 'suffix', tiers: [[20, 29], [30, 35], [36, 40]] },
  'w-resistance': { affix: 'suffix', tiers: [[20, 24], [25, 29], [30, 34], [35, 40]] },
} as const
const WAYSTONE_0_5_5 = ['w-quantity', 'w-pack-size', 'w-rare-monsters', 'w-magic-monsters', 'w-rarity', 'w-experience', 'w-gold', 'w-inaction']

describe('farm data (patch 1.0.0c)', () => {
  it('validates: sources, stats, ranges, unique ids', () => {
    expect(validateFarmData()).toEqual([])
  })
  it('every mod has a source or says unverified', () => {
    for (const m of [...farmData.tabletMods, ...farmData.waystoneMods]) expect(m.sources.length > 0 || m.confidence === 'unverified').toBe(true)
  })
  it('tier ranges satisfy min <= max and every mod id resolves', () => {
    for (const m of [...farmData.tabletMods, ...farmData.waystoneMods]) {
      expect(findMod(m.id)).toBe(m)
      for (const t of m.tiers) expect(t.min).toBeLessThanOrEqual(t.max)
    }
  })
  it('the validator catches a broken file', () => {
    const bad = structuredClone(farmData)
    bad.tabletMods[0]!.stat = 'nope'
    bad.tabletMods[1]!.tiers[0]!.min = 99
    bad.tabletMods[2]!.id = bad.tabletMods[3]!.id
    const errs = validateFarmData(bad)
    expect(errs.some((e) => e.includes('unknown stat nope'))).toBe(true)
    expect(errs.some((e) => e.includes('min > max'))).toBe(true)
    expect(errs.some((e) => e.includes('duplicate id'))).toBe(true)
  })
  it('every tablet mod is confirmed for 1.0; the six 1.0 dropped are gone', () => {
    for (const id of REMOVED_TABLET_MODS) expect(findMod(id), id).toBeUndefined()
    expect(farmData.tabletMods).toHaveLength(42)
    for (const m of farmData.tabletMods) expect(m.confidence, m.id).toBe('confirmed')
    const fromPoe2db = farmData.tabletMods.filter((m) => m.id !== 't-exp-remnant')
    for (const m of fromPoe2db) expect([['poe2db-tablet-1.0'], ['poe2db-irradiated-tablet-1.0']]).toContainEqual(m.sources)
  })
  it('the Remnant mod is the 1.0 chance for an extra Verisium Remnant', () => {
    const m = findMod('t-exp-remnant')!
    expect(m.text).toBe('Expeditions in your Maps have +(30–40)% chance to contain an additional Verisium Remnant')
    expect(m.stat).toBe('expedition_remnant_chance_+%')
    expect(m.tiers.map((t) => [t.min, t.max])).toEqual([[30, 40]])
    expect(m.sources).toEqual(['poe2crafting-expedition-tablet-1.0', 'cfnboost-tablets-1.0'])
  })
  it('seven Waystone danger mods carry their 1.0 tiers; the other eight stay 0.5.5 and unverified', () => {
    for (const [id, want] of Object.entries(WAYSTONE_1_0)) {
      const m = findMod(id)!
      expect(m.affix, id).toBe(want.affix)
      expect(m.tiers.map((t) => [t.min, t.max]), id).toEqual(want.tiers)
      expect(m.tiers.map((t) => t.tier), id).toEqual(want.tiers.map((_, i) => i + 1))
      expect(m.confidence, id).toBe('confirmed')
      expect(m.sources, id).toEqual(['poe2db-waystones-1.0', 'poe2craft-waystones-1.0', 'rankedboost-waystones-1.0'])
    }
    expect(findMod('w-resistance')!.text).not.toMatch(/Chaos/)
    const rest = farmData.waystoneMods.filter((m) => !(m.id in WAYSTONE_1_0)).map((m) => m.id)
    expect(rest.sort()).toEqual([...WAYSTONE_0_5_5].sort())
    for (const id of rest) expect(findMod(id)!.confidence, id).toBe('unverified')
  })
  it('counts confidence labels; the one fact-check "unverified" weight is counted', () => {
    const c = countByConfidence()
    expect(c.unverified).toBe(unverifiedCount)
    expect(unverifiedCount).toBeGreaterThanOrEqual(1)
  })
  it('strategy presets point at real strategies and presets', () => {
    const ids = new Set(farmingStrategies.map((s) => s.id))
    for (const [sid, pid] of Object.entries(farmData.weights.strategyPreset)) {
      expect(ids.has(sid)).toBe(true)
      expect(farmData.weights.presets[pid]).toBeDefined()
    }
  })
  it('rules come from the fact-check, not the old plan assumptions', () => {
    expect(farmData.rules.maxTabletsPerMap).toBe(3)
    expect(farmData.rules.maxTabletsPerCityMap).toBe(4)
    expect(farmData.patch).toBe('1.0.0c')
    expect(farmData.rules.tabletSlots).toEqual([{ minWaystoneMods: 0, slots: 1 }, { minWaystoneMods: 3, slots: 2 }, { minWaystoneMods: 6, slots: 3 }])
    expect(farmData.effectModifiers.map((e) => e.id)).toEqual(['matriarchs-power', 'patriarchs-power', 'history-of-the-precursors'])
    expect(farmData.rules.rarity.rare.totalBase).toBe(3)
    expect(farmData.rules.waystoneMaxModsCorrupted).toBe(10)
  })
})
