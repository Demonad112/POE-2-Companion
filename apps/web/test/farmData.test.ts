import { describe, expect, it } from 'vitest'
import { farmData, validateFarmData, unverifiedCount, countByConfidence, findMod } from '@/data/farm'
import { farmingStrategies } from '@/data/strategies'

/** Not on poe2db's 1.0 tablet table, or changed in a way this file can't express yet: still 0.5.5 rolls. */
const UNVERIFIED_TABLET_MODS = [
  't-magic-monsters', 't-rare-monsters', 't-monster-rarity', 't-gold', 't-experience',
  't-exp-remnant', 't-ovs-boss-mod', 't-ovs-hunted',
  't-item-quantity', 't-exp-artifact', 't-exp-remnant-effect', 't-del-progress',
]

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
  it('36 tablet mods are confirmed from the 1.0 poe2db table; the other 12 and every Waystone mod stay unverified', () => {
    const unverified = farmData.tabletMods.filter((m) => m.confidence === 'unverified').map((m) => m.id)
    expect(unverified.sort()).toEqual([...UNVERIFIED_TABLET_MODS].sort())
    const confirmed = farmData.tabletMods.filter((m) => m.confidence === 'confirmed')
    expect(confirmed).toHaveLength(36)
    for (const m of confirmed) expect(m.sources).toEqual(['poe2db-tablet-1.0'])
    for (const m of farmData.waystoneMods) expect(m.confidence).toBe('unverified')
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
