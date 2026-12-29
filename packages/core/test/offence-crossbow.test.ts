/**
 * #238: a crossbow skill fires its clip and reloads, so its rate is PoB's `Speed` (CalcOffence: clip size over firing
 * time plus reload time), not the weapon's. `pob2-crossbow` is built in headless PoB; its oracle is PoB's own output.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { readPobSnapshotFromCode } from '../src/pob/export.js'
import { buildSkillInputs, type OffenceData } from '../src/offence/input.js'
import { calcPass } from '../src/offence/pass.js'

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
const oracle = JSON.parse(readFileSync(here('./reference/pob2-crossbow/groups.oracle.json'), 'utf8')).rows as { group: number; skill: string; Speed: number; TotalDPS: number }[]
const inputs = buildSkillInputs(await readPobSnapshotFromCode(readFileSync(here('./reference/pob2-crossbow/code.txt'), 'utf8').trim()), data)

const NAMES = ['Armour Piercing Rounds', 'Fragmentation Rounds', 'High Velocity Rounds', 'Rapid Shot', 'Galvanic Rounds', 'Explosive Shot', 'Permafrost Bolts']

describe('crossbow skills reload (PoB CalcOffence)', () => {
  it.each(NAMES)('%s: PoB\'s rate, with reloading', (name) => {
    const found = inputs.find((s) => s.name === name)!
    const pob = oracle.find((r) => r.group === found.group && r.skill === name)!
    expect(calcPass(found.input!).Speed! / pob.Speed).toBeCloseTo(1, 3)
  })

  it.each(NAMES)('%s: damage per second within 15%% of PoB', (name) => {
    const found = inputs.find((s) => s.name === name)!
    const pob = oracle.find((r) => r.group === found.group && r.skill === name)!
    expect(Math.abs(calcPass(found.input!).TotalDPS! / pob.TotalDPS - 1)).toBeLessThan(0.15)
  })
})
