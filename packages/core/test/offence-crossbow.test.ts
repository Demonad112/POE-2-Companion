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

// PoB: `EffectiveBoltCount` = bolts / (1 - chance), and `Speed` = 1 / ((firing time + reload time) / effective bolts).
describe('a chance to not expend Ammunition (PoB ChanceToNotConsumeAmmo)', () => {
  const NAME = 'Armour Piercing Rounds'
  const code = readFileSync(here('./reference/pob2-crossbow/code.txt'), 'utf8').trim()
  type Snap = Awaited<ReturnType<typeof readPobSnapshotFromCode>>

  async function pass(change: (snap: Snap) => void) {
    // Cloned: decoded codes are cached and shared.
    const snap = structuredClone(await readPobSnapshotFromCode(code))
    change(snap)
    const input = buildSkillInputs(snap, data).find((s) => s.name === NAME && s.input)!.input!
    return { input, speed: calcPass(input).Speed! }
  }
  const reloaded = (snap: Snap) => { snap.config.sets[0]!.inputs.conditionReloadedRecently = true }
  const line = (text: string) => (snap: Snap) => { snap.items.items[0]!.raw += `\n${text}` }

  /** PoB's rate for the same clip when each bolt is kept `chance` of the time. */
  async function expected(chance: number): Promise<number> {
    const { input, speed } = await pass(() => {})
    const { crossbow, ...bare } = input.skill
    const firing = calcPass({ ...input, skill: bare }).Speed!
    const bolts = crossbow!.bolts
    const reload = bolts / speed - bolts / firing
    const kept = bolts / (1 - chance)
    return kept / (kept / firing + reload)
  }

  it('reads the corrupted crossbow\'s one-line mod', async () => {
    const { speed } = await pass(line('Bolts fired by Crossbow Attacks have 20% chance to not expend Ammunition'))
    expect(speed).toBeCloseTo(await expected(0.2), 6)
  })

  it('reads a passive whose sentence is stored as two lines (7062), only after a reload', async () => {
    const take = (snap: Snap) => { snap.tree.specs[0]!.nodes.push(7062) }
    expect((await pass((s) => { take(s); reloaded(s) })).speed).toBeCloseTo(await expected(0.3), 6)
    expect((await pass(take)).speed).toBeCloseTo(await expected(0), 6)
  })

  it('reads an item mod written over two lines', async () => {
    const mod = line("Bolts fired by Crossbow Attacks have 50% chance to not\nexpend Ammunition if you've Reloaded Recently")
    expect((await pass((s) => { mod(s); reloaded(s) })).speed).toBeCloseTo(await expected(0.5), 6)
  })
})
