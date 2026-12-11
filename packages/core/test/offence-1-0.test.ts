/** PoE2 1.0 (PoB2 0.25.0) offence rules: Critical Weakness, Fully Broken Armour, conditions, Inevitable Crits. */

import { describe, expect, it } from 'vitest'
import { CONDITION_KEYS, parseModLine, type Mod } from '../src/offence/parse.js'
import { zeroTypes } from '../src/offence/conversion.js'
import { calcPass, type PassInput } from '../src/offence/pass.js'
import { readPobSnapshot } from '../src/pob/snapshot.js'
import { configConditions, enemyFromConfig } from '../src/offence/input.js'
import { readPobConfig } from '../src/pob/config.js'

const none = zeroTypes()
const mods = (...lines: string[]): Mod[] => lines.flatMap((l) => parseModLine(l) ?? [])

function input(over: Partial<PassInput> = {}): PassInput {
  return {
    weapon: { type: 'Staff', min: { ...none, physical: 100 }, max: { ...none, physical: 100 }, critChance: 5, attackRate: 1 },
    skill: { isAttack: true, isSpell: false, melee: true, area: false, projectile: false, baseMultiplier: 1, attackSpeedMultiplier: 0, castTime: 1, conversion: [] } as never,
    mods: [],
    conds: new Set(),
    enemy: { resist: { ...none } },
    ...over,
  }
}

describe('Critical Weakness (+1% total crit chance per stack, after increased and more)', () => {
  it('adds flat points after increased and more, not into the base', () => {
    const m = mods('100% increased Critical Hit Chance')
    expect(calcPass(input({ mods: m })).CritChance).toBeCloseTo(10)
    expect(calcPass(input({ mods: m, enemy: { resist: { ...none }, criticalWeaknessStacks: 10 } })).CritChance).toBeCloseTo(20)
  })
  it('clamps stacks to 0-10 and caps the total at 100', () => {
    expect(calcPass(input({ enemy: { resist: { ...none }, criticalWeaknessStacks: 50 } })).CritChance).toBeCloseTo(15)
    expect(calcPass(input({ enemy: { resist: { ...none }, criticalWeaknessStacks: -3 } })).CritChance).toBeCloseTo(5)
    const w = input({ weapon: { ...input().weapon!, critChance: 98 }, enemy: { resist: { ...none }, criticalWeaknessStacks: 10 } })
    expect(calcPass(w).CritChance).toBe(100)
  })
  it('reads the stacks from the config (default 10 when the box is ticked)', () => {
    const on = readPobSnapshot('<PathOfBuilding><Config activeConfigSet="1"><ConfigSet id="1"><Input name="conditionEnemyCriticalWeakness" boolean="true"/></ConfigSet></Config></PathOfBuilding>')
    expect(enemyFromConfig(on).criticalWeaknessStacks).toBe(10)
    const four = readPobSnapshot('<PathOfBuilding><Config activeConfigSet="1"><ConfigSet id="1"><Input name="conditionEnemyCriticalWeakness" boolean="true"/><Input name="enemyCriticalWeaknessStacks" number="4"/></ConfigSet></Config></PathOfBuilding>')
    expect(enemyFromConfig(four).criticalWeaknessStacks).toBe(4)
    expect(enemyFromConfig(readPobSnapshot('<PathOfBuilding/>')).criticalWeaknessStacks).toBe(0)
  })
})

describe('Fully Broken Armour (25% increased physical damage taken from hits)', () => {
  const base = (over: Partial<PassInput['enemy']> = {}) => calcPass(input({ enemy: { resist: { ...none }, ...over } })).AverageHit!
  it('is 25% increased physical taken, and only physical', () => {
    expect(base({ fullyBroken: true }) / base()).toBeCloseTo(1.25)
  })
  it('scales with the effect mods', () => {
    const m = mods('100% increased effect of Fully Broken Armour')
    expect(calcPass(input({ mods: m, enemy: { resist: { ...none }, fullyBroken: true } })).AverageHit! / base()).toBeCloseTo(1.5)
  })
  it('does not apply when armour is not fully broken', () => {
    expect(base({ fullyBroken: false })).toBe(base())
  })
  it('applies to all damage with the "increases all damage taken" flag', () => {
    const lightning = { ...input().weapon!, min: { ...none, lightning: 100 }, max: { ...none, lightning: 100 } }
    const run = (m: Mod[]) => calcPass(input({ weapon: lightning, mods: m, enemy: { resist: { ...none }, fullyBroken: true } })).AverageHit!
    expect(run(mods('Fully Broken Armour you inflict increases all damage taken from hits instead'))).toBeCloseTo(125)
    expect(run([])).toBeCloseTo(100)
  })
  it('reads fully broken from the config: broken and no stack count', () => {
    const cfg = (extra: string) =>
      readPobSnapshot(`<PathOfBuilding><Config activeConfigSet="1"><ConfigSet id="1"><Input name="conditionEnemyArmourBroken" boolean="true"/><Input name="enemyArmour" number="1000"/>${extra}</ConfigSet></Config></PathOfBuilding>`)
    expect(enemyFromConfig(cfg(''))).toMatchObject({ fullyBroken: true, armour: 0 })
    expect(enemyFromConfig(cfg('<Input name="multiplierArmourBreak" number="300"/>'))).toMatchObject({ fullyBroken: false, armour: 700 })
  })
})

describe('1.0 conditions', () => {
  const key = (text: string) => CONDITION_KEYS.find(([re]) => re.test(text))?.[1]
  it('maps the charge-consumed, flask-used and martial-weapon wordings', () => {
    expect(key('if you have consumed a Frenzy Charge in the past 8 seconds')).toBe('consumedFrenzyCharge')
    expect(key('if you have used a Life Flask in the past 10 seconds')).toBe('usedLifeFlask')
    expect(key('if you have used a flask in the past 4 seconds')).toBe('usedFlask')
    expect(key('while wielding a martial weapon')).toBe('martialWeapon')
  })
  it('switches them on from the config', () => {
    const snap = readPobSnapshot('<PathOfBuilding><Config activeConfigSet="1"><ConfigSet id="1"><Input name="conditionUsingLifeFlask" boolean="true"/><Input name="useFrenzyCharges" boolean="true"/></ConfigSet></Config></PathOfBuilding>')
    const c = configConditions(snap)
    expect(c.has('usedLifeFlask') && c.has('usedFlask') && c.has('consumedFrenzyCharge')).toBe(true)
  })
  it('labels the new config rows', () => {
    const snap = readPobSnapshot('<PathOfBuilding><Config activeConfigSet="1"><ConfigSet id="1"><Input name="conditionEnemyCriticalWeakness" boolean="true"/></ConfigSet></Config></PathOfBuilding>')
    expect(JSON.stringify(readPobConfig(snap))).toContain('critically weak')
  })
})

describe('Inevitable Crits', () => {
  it('is not modelled: the line is reported unread, never guessed', () => {
    expect(parseModLine('Inevitable Critical Hits')).toBeNull()
  })
})

describe('leech stat rename (PoB2 0.25.0)', () => {
  it('reads *LeechRateTotal, and aliases the old *LeechRate for older codes', async () => {
    const { withLeechRateTotal } = await import('../src/pob/export.js')
    expect(withLeechRateTotal({ LifeLeechRate: 12 }).LifeLeechRateTotal).toBe(12)
    expect(withLeechRateTotal({ LifeLeechRate: 12, LifeLeechRateTotal: 30 }).LifeLeechRateTotal).toBe(30)
    expect(withLeechRateTotal({}).ManaLeechRateTotal).toBeUndefined()
  })
})
