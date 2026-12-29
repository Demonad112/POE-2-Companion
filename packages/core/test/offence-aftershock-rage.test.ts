/** #266: aftershock chance multiplies a slam's DPS (PoB CalcOffence `AftershockEffect`), and Rage stops at PoB's maximum. */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { readPobSnapshotFromCode } from '../src/pob/export.js'
import { readPobSnapshot } from '../src/pob/snapshot.js'
import { buildSkillInputs, type OffenceData } from '../src/offence/input.js'
import { parseModLine } from '../src/offence/parse.js'
import { calcPass } from '../src/offence/pass.js'

const weapon = (type: string) => ({ type, weapon: { AttackRateBase: 1, CritChanceBase: 0, PhysicalMin: 100, PhysicalMax: 100 } })
const attack = { castTime: 1, flags: ['attack', 'melee'], constants: [], levels: [[1, 0]] }
const data: OffenceData = {
  bases: { 'Test Mace': weapon('One Hand Mace'), 'Test Maul': weapon('Two Hand Mace'), 'Test Axe': weapon('One Hand Axe') },
  skillLevels: { Crush: attack, Stab: attack, Earthquake: attack },
  skillTypes: { Crush: ['Attack', 'Melee', 'Slam'], Stab: ['Attack', 'Melee'], Earthquake: ['Attack', 'Melee', 'Slam'] },
  supports: [
    { name: 'Enraged', unmapped: [], effects: [{ stat: 'enraged', value: 35, mods: [{ name: 'Damage', type: 'MORE', flags: [], conditional: true, conditions: ['Rage'], tags: [{ type: 'MultiplierThreshold', var: 'Rage', threshold: 10 }] }] }] },
  ],
  treeNodes: {},
}

interface Build { lines?: string; base?: string; off?: string; stats?: string; config?: string; support?: string }
const item = (id: number, base: string, lines = '') => `<Item id="${id}">Rarity: NORMAL\n${base}\nImplicits: 0\n${lines}</Item>`
const run = (skill: string, b: Build = {}) =>
  calcPass(
    buildSkillInputs(
      readPobSnapshot(`<PathOfBuilding2>
<Build level="90" mainSocketGroup="1">${b.stats ?? ''}</Build>
<Skills activeSkillSet="1"><SkillSet id="1"><Skill enabled="true"><Gem nameSpec="${skill}" skillId="${skill}Player" level="1" quality="0" enabled="true"/>${b.support ? `<Gem nameSpec="${b.support}" skillId="Support${b.support}" level="1" quality="0" enabled="true"/>` : ''}</Skill></SkillSet></Skills>
<Tree activeSpec="1"><Spec nodes=""/></Tree>
<Items activeItemSet="1">${item(1, b.base ?? 'Test Mace')}${item(2, 'Ring', b.lines)}${item(3, b.off ?? 'Ring')}
<ItemSet id="1"><Slot name="Weapon 1" itemId="1"/>${b.off ? '<Slot name="Weapon 2" itemId="3"/>' : ''}<Slot name="Ring 1" itemId="2"/></ItemSet></Items>
<Config activeConfigSet="1"><ConfigSet id="1">${b.config ?? ''}</ConfigSet></Config>
</PathOfBuilding2>`),
      data,
    )[0]!.input!,
  )
const dps = (skill: string, b?: Build) => run(skill, b).TotalDPS!

const SLAM = '10% Surpassing chance for Slam Skills to cause an Aftershock'
const YOURSELF = '5% Surpassing chance for Slam Skills you use yourself to cause an Aftershock'
const MACE = '8% Surpassing chance for Mace Slam Skills you use yourself to cause an Aftershock'
const ADDITIONAL = 'Slam Skills you use yourself cause an additional Aftershock'

describe('aftershocks', () => {
  it.each([[SLAM, 110], [YOURSELF, 105], [MACE, 108], [ADDITIONAL, 200]])('%s', (lines, expected) => {
    expect(dps('Crush', { lines })).toBeCloseTo(expected)
    expect(dps('Stab', { lines })).toBeCloseTo(100)
  })
  it('adds the chances up, past 100%, and leaves the hit alone', () => {
    const out = run('Crush', { lines: [SLAM, YOURSELF, MACE, ADDITIONAL].join('\n') })
    expect(out.TotalDPS).toBeCloseTo(223)
    expect(out.AverageDamage).toBeCloseTo(100)
  })
  it('counts once with two weapons', () => {
    expect(dps('Crush', { lines: MACE, off: 'Test Mace' })).toBeCloseTo(108)
  })
  it('the Mace line needs a mace, of either size', () => {
    expect(dps('Crush', { lines: MACE, base: 'Test Maul' })).toBeCloseTo(108)
    expect(dps('Crush', { lines: MACE, base: 'Test Axe' })).toBeCloseTo(100)
  })
  it('leaves Earthquake’s first hit alone: PoB gives aftershocks to its second part only', () => {
    expect(dps('Earthquake', { lines: ADDITIONAL })).toBeCloseTo(100)
  })
  it('reads every such line in the passive tree', () => {
    const { nodes } = JSON.parse(readFileSync(fileURLToPath(new URL('../../data/generated/passive-tree.json', import.meta.url)), 'utf8')) as { nodes: Record<string, { s?: string[] }> }
    const lines = Object.values(nodes).flatMap((n) => n.s ?? []).filter((l) => /Surpassing chance for (Mace )?Slam Skills/.test(l))
    expect(lines.length).toBeGreaterThan(10)
    for (const line of lines) expect(parseModLine(line), line).toMatchObject([{ kind: 'base', stat: 'aftershockChance', value: Number.parseInt(line) }])
  })
})

it('a line for one weapon class covers its one-handed and two-handed kinds', () => {
  const lines = '20% increased Damage with Axes'
  expect(dps('Stab', { lines, base: 'Test Axe' })).toBeCloseTo(120)
  expect(dps('Stab', { lines })).toBeCloseTo(100)
})

describe('Rage', () => {
  const config = (n: number) => `<Input name="multiplierRage" number="${n}"/>`
  const stats = (n: number) => `<PlayerStat stat="Rage" value="${n}"/>`
  it('is the code’s saved Rage, whatever the config says', () => {
    expect(dps('Stab', { config: config(100), stats: stats(42) })).toBeCloseTo(142)
    expect(dps('Stab', { config: config(20), stats: stats(0) })).toBeCloseTo(100)
    expect(dps('Stab', { stats: stats(38.5) })).toBeCloseTo(138)
  })
  it('is the config’s number up to 30 when the code saves none', () => {
    expect(dps('Stab', { config: config(20) })).toBeCloseTo(120)
    expect(dps('Stab', { config: config(100) })).toBeCloseTo(130)
  })
  it('is the same number a support’s Rage condition reads', () => {
    expect(dps('Stab', { config: config(20), stats: stats(0), support: 'Enraged' })).toBeCloseTo(100)
    expect(dps('Stab', { config: config(20), support: 'Enraged' })).toBeCloseTo(120 * 1.35)
  })
  it('typed as 100 on the Smith of Kitava code, changes no estimate', async () => {
    const gen = (f: string) => JSON.parse(readFileSync(fileURLToPath(new URL(`../../data/generated/${f}.json`, import.meta.url)), 'utf8'))
    const skills = gen('pob-skills')
    const real: OffenceData = { bases: gen('bases').bases, skillLevels: gen('skill-levels').actives, exposure: gen('skill-levels').exposure, skillTypes: skills.actives, supports: skills.supports, treeNodes: gen('passive-tree').nodes }
    const code = readFileSync(fileURLToPath(new URL('./reference/poe2db-smith-of-kitava-shield-wall-99/code.txt', import.meta.url)), 'utf8').trim()
    // Cloned: decoded codes are cached and shared.
    const snap = structuredClone(await readPobSnapshotFromCode(code))
    const estimates = () => buildSkillInputs(snap, real).map((s) => s.input && calcPass(s.input).TotalDPS)
    const before = estimates()
    for (const set of snap.config.sets) set.inputs.multiplierRage = 100
    expect(estimates()).toEqual(before)
  })
})
