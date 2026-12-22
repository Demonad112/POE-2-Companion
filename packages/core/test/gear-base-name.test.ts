/** A magic item's one affixed name, and an "Exceptional" type line, still resolve to their base. */

import { describe, expect, it } from 'vitest'
import { analyzeItem } from '../src/gear/analyze.js'
import { builderBlock } from '../src/gear/builder.js'
import { BaseCatalog } from '../src/gear/bases.js'
import { ModTiers } from '../src/gear/tiers.js'
import type { EquippedItem } from '../src/model/slots.js'

const names = ['Iron Ring', 'Waxed Jacket', 'Runeforged Waxed Jacket', 'Ornate Plate', 'Fists of Stone']
const tiers = new ModTiers({
  version: 1,
  generatedFrom: ['inline'],
  note: '',
  baseTags: Object.fromEntries(names.map((n) => [n, ['ring']])),
  baseClass: Object.fromEntries(names.map((n) => [n, 'Ring'])),
  mods: {},
})

describe('baseNameOf', () => {
  it.each([
    ['Humming Iron Ring of Plunder', 'Magic', 'Iron Ring'],
    ["Nymph's Waxed Jacket of the Penguin", 'Magic', 'Waxed Jacket'],
    ['Iron Ring of Plunder', 'Magic', 'Iron Ring'],
    ['Humming Runeforged Waxed Jacket', 'Magic', 'Runeforged Waxed Jacket'],
    ['Heavy Fists of Stone of the Ox', 'Magic', 'Fists of Stone'],
    ['Exceptional Ornate Plate', 'Normal', 'Ornate Plate'],
    ['Superior Ornate Plate', 'Rare', 'Ornate Plate'],
  ])('%s (%s) is a %s', (typeLine, rarity, base) => {
    expect(tiers.baseNameOf(typeLine, rarity)).toBe(base)
  })

  it('leaves a name it cannot tell alone', () => {
    expect(tiers.baseNameOf('Golden Obi', 'Magic')).toBe('Golden Obi')
    // Only a magic item's line carries affixes, so a rare's unknown base is not guessed from part of it.
    expect(tiers.baseNameOf('Gilded Iron Ring', 'Rare')).toBe('Gilded Iron Ring')
  })

  it('lets the item builder open a magic ring', () => {
    const item: EquippedItem = {
      slotId: 8,
      slotLabel: 'Ring 1',
      active: true,
      name: 'Humming Iron Ring of Plunder',
      baseType: 'Humming Iron Ring of Plunder',
      itemLevel: 60,
      rarity: 'Magic',
      corrupted: false,
      mods: [],
      inactiveMods: [],
      raw: { itemSlot: 8, itemData: { frameType: 1 } },
    }
    const equipped = analyzeItem(item, tiers)
    expect(equipped.baseType).toBe('Iron Ring')
    expect(equipped.name).toBe('Humming Iron Ring of Plunder')
    const catalog = new BaseCatalog({ version: 1, generatedFrom: 'inline', bases: {} })
    expect(builderBlock({ slotId: 8, equipped, equippedRaw: item, tiers, catalog })).toBeNull()
  })
})
