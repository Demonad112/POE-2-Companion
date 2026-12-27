/**
 * C1: a recraft finding names every resistance the swap moves, the line it removes as well as the one it adds, so the
 * what-if can take the removed line off too.
 */

import { describe, expect, it } from 'vitest'
import { analyzeDefense } from '../src/defense/index.js'
import { ModTiers, type ModTierData } from '../src/gear/tiers.js'
import { normalizeItems } from '../src/model/slots.js'
import type { CharModel } from '../src/model/types.js'
import { gearRecommendations } from '../src/recommend/gear.js'

const FIRE = 'base_fire_damage_resistance_%'
const CHAOS = 'base_chaos_damage_resistance_%'

const tiers = new ModTiers({
  version: 1,
  generatedFrom: ['inline test data'],
  note: '',
  baseTags: { 'Test Ring': ['ring'] },
  baseClass: { 'Test Ring': 'Ring' },
  mods: {
    FireRes1: { g: 'FireResistance', t: 's', lvl: 1, name: 'of Fire', stats: [[FIRE, 10, 40]], text: '+(10-40)% to Fire Resistance', spawn: [['ring', 1]] },
    ChaosRes1: { g: 'ChaosResistance', t: 's', lvl: 1, name: 'of Chaos', stats: [[CHAOS, 24, 27]], text: '+(24-27)% to Chaos Resistance', spawn: [['ring', 1]] },
  },
} satisfies ModTierData)

const build = (fireLine: number) => {
  const model = {
    defensiveStats: {
      fireResistance: 75,
      fireResistanceMax: 75,
      fireResistanceOverCap: 18,
      coldResistance: 75,
      coldResistanceMax: 75,
      coldResistanceOverCap: 0,
      lightningResistance: 75,
      lightningResistanceMax: 75,
      lightningResistanceOverCap: 0,
      chaosResistance: 39,
      chaosResistanceMax: 75,
      chaosResistanceOverCap: 0,
    },
    items: [
      {
        itemSlot: 8,
        itemData: { name: 'Ring A', typeLine: 'Test Ring', baseType: 'Test Ring', ilvl: 80, frameType: 2, mods: { explicit: [{ id: 'FireRes1', stats: { [FIRE]: fireLine } }] } },
      },
    ],
  } as unknown as CharModel
  return gearRecommendations({ items: normalizeItems(model), defense: analyzeDefense(model), tiers })
}

describe('a recraft finding names what it removes', () => {
  it('a 38% fire line on 18% spare: fire loses all 38, chaos gains the guaranteed 24', () => {
    expect(build(38).find((r) => r.id === 'gear-swap-chaos')?.resistanceChanges).toEqual({ fire: -38, chaos: 24 })
  })

  it('a line that is all spare names its loss the same way', () => {
    expect(build(16).find((r) => r.id === 'gear-swap-chaos')?.resistanceChanges).toEqual({ fire: -16, chaos: 24 })
  })
})
