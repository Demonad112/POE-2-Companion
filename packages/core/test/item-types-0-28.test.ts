/**
 * PoB2 0.28.0 renamed item types: `Shield` split into Tower Shield, Crest Shield, Targe and Buckler, and a quarterstaff
 * is a `Quarterstaff`, no longer a `Staff` with the sub-type "Warstaff" (caster staves keep `Staff`). These tests cover
 * every place core reads a type, on the shipped data.
 */

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BaseCatalog, type BaseData } from '../src/gear/bases.js'
import { compareTarget } from '../src/gear/compare-target.js'
import { ModTiers, type ModTierData } from '../src/gear/tiers.js'
import { calcPass, type PassInput } from '../src/offence/pass.js'
import { parseModLine, type Mod } from '../src/offence/parse.js'
import { zeroTypes } from '../src/offence/conversion.js'

const json = (name: string) => JSON.parse(readFileSync(new URL(`../../data/generated/${name}`, import.meta.url), 'utf8'))
const catalog = new BaseCatalog(json('bases.json') as BaseData)
const tiers = new ModTiers(json('mod-tiers.json') as ModTierData)
const SHIELDS = ['Tower Shield', 'Crest Shield', 'Targe', 'Buckler']
const namesOf = (type: string) => catalog.names().filter((n) => catalog.get(n)!.type === type)
const typesNear = (name: string) => [...new Set(catalog.sameSlot(name).map((b) => b.base.type))].sort()

describe('renamed item types (PoB2 0.28.0)', () => {
  it('ships the new types and no leftover "Shield"', () => {
    for (const type of [...SHIELDS, 'Quarterstaff', 'Staff']) expect(namesOf(type).length, type).toBeGreaterThan(0)
    expect(namesOf('Shield')).toEqual([])
    expect(namesOf('Staff').some((n) => n.includes('Quarterstaff'))).toBe(false)
  })

  it('offers every kind of shield in place of a shield', () => {
    for (const type of SHIELDS) {
      const own = namesOf(type).find((n) => catalog.get(n)!.obtainable)!
      expect(typesNear(own), own).toEqual([...SHIELDS].sort())
    }
  })

  it('never offers a caster staff in place of a quarterstaff, or the reverse', () => {
    expect(typesNear('Aegis Quarterstaff')).toEqual(['Quarterstaff'])
    expect(typesNear('Ashen Staff')).toEqual(['Staff'])
  })

  it('keeps the game class of every such base, so its slot is known', () => {
    const slot = (baseType: string) => compareTarget({ candidate: { name: 'New', baseType }, equipped: [], tiers })
    const expected = { 'Tower Shield': 'Shield', 'Crest Shield': 'Shield', Targe: 'Shield', Buckler: 'Buckler', Quarterstaff: 'Warstaff', Staff: 'Staff' }
    for (const [type, cls] of Object.entries(expected)) {
      for (const name of namesOf(type)) {
        expect(tiers.classForBase(name), name).toBe(cls)
        expect(slot(name).kind, name).not.toBe('unknown')
      }
    }
  })

  it('reads quarterstaff and staff modifiers as different weapons', () => {
    const weaponOf = (line: string) => parseModLine(line)?.[0]?.weapon
    expect(weaponOf('10% increased Damage with Quarterstaves')).toBe('Quarterstaff')
    expect(weaponOf('16% increased Critical Damage Bonus with Quarterstaves')).toBe('Quarterstaff')
    expect(weaponOf('10% increased Damage with Staves')).toBe('Staff')
  })

  it("applies a quarterstaff modifier to a quarterstaff's PoB type only", () => {
    const none = zeroTypes()
    const hit = (type: string, mods: Mod[]) => {
      const input: PassInput = {
        weapon: { type, min: { ...none, physical: 100 }, max: { ...none, physical: 100 }, critChance: 5, attackRate: 1 },
        skill: { isAttack: true, isSpell: false, melee: true, area: false, projectile: false, baseMultiplier: 1, attackSpeedMultiplier: 0, castTime: 1, conversion: [] },
        mods, conds: new Set(), enemy: { resist: { ...none } },
      }
      return calcPass(input).PhysicalHitAverage!
    }
    const mods = parseModLine('50% increased Damage with Quarterstaves')!
    const type = catalog.get('Aegis Quarterstaff')!.type
    expect(hit(type, mods) / hit(type, [])).toBeCloseTo(1.5)
    expect(hit('Staff', mods) / hit('Staff', [])).toBeCloseTo(1)
  })
})
