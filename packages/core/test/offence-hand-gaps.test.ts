/**
 * Old item 22 (#210): swing time and dual wielding, on the 1.0 reference codes, against PoB's `Speed` for the same group
 * (groups.oracle.json). Damage gaps in these rows are recorded in offence-accuracy.test.ts.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { readPobSnapshotFromCode } from '../src/pob/export.js'
import { buildSkillInputs, type OffenceData } from '../src/offence/input.js'
import { calcPass, type PassInput } from '../src/offence/pass.js'

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const gen = (f: string) => JSON.parse(readFileSync(here(`../../data/generated/${f}.json`), 'utf8'))
const skills = gen('pob-skills')
const data: OffenceData = {
  bases: gen('bases').bases,
  skillLevels: gen('skill-levels').actives,
  exposure: gen('skill-levels').exposure,
  skillTypes: skills.actives,
  supports: skills.supports,
  treeNodes: gen('passive-tree').nodes,
}

async function speeds(name: string, skill: string): Promise<{ core: number; pob: number }> {
  const snap = await readPobSnapshotFromCode(readFileSync(here(`./reference/${name}/code.txt`), 'utf8').trim())
  const rows = JSON.parse(readFileSync(here(`./reference/${name}/groups.oracle.json`), 'utf8')).rows as { group: number; skill: string; Speed: number }[]
  const found = buildSkillInputs(snap, data).find((s) => s.name === skill && s.input)!
  return { core: calcPass(found.input!).Speed!, pob: rows.find((r) => r.group === found.group && r.skill === skill)!.Speed }
}

describe('a gem level that adds to the attack time (PoB additionalAttackTime)', () => {
  it.each(['Leap Slam', 'Shield Charge'])('%s attacks at PoB\'s rate', async (skill) => {
    const { core, pob } = await speeds('poe2db-smith-of-kitava-shield-wall-99', skill)
    expect(core).toBeCloseTo(pob, 2)
  })
})

// #224: the build wears Mageblood with Legacy of Basalt twice and "31% increased effect per duplicate", so PoB counts
// Legacy of Silver's 30% as floor(30 x 1.31) = 39%.
describe('Mageblood\'s effect per duplicate Legacy (PoB CalcPerform `MagesLegacyEffect`)', () => {
  it('Shield Wall attacks at PoB\'s rate', async () => {
    const { core, pob } = await speeds('poe2db-smith-of-kitava-shield-wall-99', 'Shield Wall')
    expect(core).toBeCloseTo(pob, 2)
  })

  // PoB counts each Legacy by name and adds its effect once; a duplicate only raises `MagesLegacyEffect`.
  it('applies a repeated Legacy once, at the raised effect', async () => {
    // Cloned: decoded codes are cached and shared.
    const snap = structuredClone(await readPobSnapshotFromCode(readFileSync(here('./reference/poe2db-smith-of-kitava-shield-wall-99/code.txt'), 'utf8').trim()))
    const belt = snap.items.items.find((i) => /^Mageblood$/m.test(i.raw))!
    belt.raw = belt.raw.replaceAll('Legacy of Basalt', 'Legacy of Silver')
    const mods = buildSkillInputs(snap, data).find((s) => s.name === 'Shield Wall' && s.input)!.input!.mods
    // Three Silvers are two duplicates: floor(30 x 1.62).
    expect(mods.filter((m) => m.text === 'Legacy of Silver').map((m) => m.value)).toEqual([48])
  })
})

describe('two weapons of one type (PoB runs a pass per hand and alternates)', () => {
  it.each([
    ['poe2db-shadow-fire-trap-22', 'Viper Strike'],
    ['poe2db-shadow-fire-trap-22', 'Ethereal Knives'],
    ['poe2db-shadow-fire-trap-22', 'Blade of Night'],
    ['pob2-1-0', 'Blade of Night'],
  ])('%s: %s attacks at PoB\'s rate', async (name, skill) => {
    const { core, pob } = await speeds(name, skill)
    expect(core).toBeCloseTo(pob, 2)
  })

  const hand = (physical: number, attackRate: number) => ({
    type: 'Dagger',
    min: { physical, lightning: 0, cold: 0, fire: 0, chaos: 0 },
    max: { physical, lightning: 0, cold: 0, fire: 0, chaos: 0 },
    critChance: 0,
    attackRate,
  })
  const input: PassInput = {
    weapon: hand(100, 1),
    skill: { isAttack: true, isSpell: false, melee: true, area: false, projectile: false, baseMultiplier: 1, attackSpeedMultiplier: 0, castTime: 1, conversion: [] },
    mods: [],
    conds: new Set(),
    enemy: { resist: { physical: 0, lightning: 0, cold: 0, fire: 0, chaos: 0 } },
  }

  it('averages the two hits, and takes the harmonic mean of the two attack rates', () => {
    const out = calcPass({ ...input, offHand: { weapon: hand(300, 2), mods: [] } })
    expect(out.Speed).toBeCloseTo(2 / (1 / 1 + 1 / 2), 6)
    expect(out.AverageDamage).toBeCloseTo(200, 6)
    expect(out.TotalDPS).toBeCloseTo(200 * (4 / 3), 6)
  })

  it('counts both hits for a skill that strikes with both weapons (Viper Strike)', async () => {
    const snap = await readPobSnapshotFromCode(readFileSync(here('./reference/poe2db-shadow-fire-trap-22/code.txt'), 'utf8').trim())
    const inputs = buildSkillInputs(snap, data)
    expect(inputs.find((s) => s.name === 'Viper Strike')!.input!.skill.doubleHits).toBe(true)
    expect(inputs.find((s) => s.name === 'Ethereal Knives')!.input!.skill.doubleHits).toBeUndefined()
    const off = { weapon: hand(100, 1), mods: [] }
    const once = calcPass({ ...input, offHand: off })
    const twice = calcPass({ ...input, offHand: off, skill: { ...input.skill, doubleHits: true } })
    expect(twice.Speed).toBeCloseTo(once.Speed!, 6)
    expect(twice.TotalDPS).toBeCloseTo(once.TotalDPS! * 2, 6)
  })

  it('counts each hand\'s own chance to hit', () => {
    const enemy = { ...input.enemy, evasion: 1000 }
    const main = calcPass({ ...input, enemy, accuracy: 1000 })
    const off = calcPass({ ...input, weapon: hand(300, 1), enemy, accuracy: 300 })
    const both = calcPass({ ...input, enemy, accuracy: 1000, offHand: { weapon: hand(300, 1), mods: [], accuracy: 300 } })
    expect(both.TotalDPS).toBeCloseTo((main.TotalDPS! + off.TotalDPS!) / 2, 6)
  })
})
