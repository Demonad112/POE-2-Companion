/** STATE item 16, phase 1: what every attack needs (hit chance, weapon set, exposure) and a trap's own hit. */

import { describe, expect, it } from 'vitest'
import { buildSkillInputs, type OffenceData } from '../src/offence/input.js'
import { accuracyAt, calcPass, hitChance } from '../src/offence/pass.js'
import { parseModLine } from '../src/offence/parse.js'
import { readPobSnapshot } from '../src/pob/snapshot.js'

const weapon = (min: number, crit = 10) => ({ type: 'Dagger', weapon: { AttackRateBase: 1, CritChanceBase: crit, PhysicalMin: min, PhysicalMax: min } })

const data: OffenceData = {
  bases: { 'Test Dagger': weapon(100), 'Swap Dagger': weapon(300) },
  skillLevels: {
    Stab: { castTime: 1, flags: ['attack'], constants: [], levels: [[1, 0], [1, 0]] },
    'Sure Stab': { castTime: 1, flags: ['attack'], constants: [], levels: [[1, 0]], alwaysHits: true },
    'Test Trap': {
      castTime: 1, flags: ['attack'], constants: [], levels: [[1, 0, 6, 2], [1, 0, 6, 2], [1, 0, 6, 2]],
      hit: { flags: ['area', 'attack'], constants: [['active_skill_base_physical_damage_%_to_convert_to_fire', 100]], types: ['Area', 'Attack', 'Hit'], levels: [[2], [3], [4]] },
    },
  },
  skillTypes: { Stab: ['Attack', 'Melee'], 'Sure Stab': ['Attack', 'Melee'], 'Test Trap': ['Attack', 'ThrowsTrap', 'Cooldown'], 'Frost Bomb': ['Spell'] },
  supports: [
    { name: 'Affliction', unmapped: [], effects: [{ stat: 'dot', value: 30, mods: [{ name: 'Damage', type: 'MORE', flags: ['Dot'], conditional: false }] }] },
  ],
  treeNodes: { '7': { n: 'Set 2 node', s: ['50% increased Attack Damage'] } },
  exposure: { 'Frost Bomb': 30 },
}

const gem = (name: string, id = `${name}Player`) => `<Gem nameSpec="${name}" skillId="${id}" level="1" quality="0" enabled="true"/>`
const group = (attrs: string, ...gems: string[]) => `<Skill enabled="true" ${attrs}>${gems.join('')}</Skill>`
const snap = (groups: string, extra: { stats?: string; config?: string; item?: string } = {}) =>
  readPobSnapshot(`<PathOfBuilding2>
<Build level="20" mainSocketGroup="1">${extra.stats ?? '<PlayerStat stat="MainHandAccuracy" value="342"/>'}</Build>
<Skills activeSkillSet="1"><SkillSet id="1">${groups}</SkillSet></Skills>
<Tree activeSpec="1"><Spec nodes="7"><WeaponSet2 nodes="7"/></Spec></Tree>
<Items activeItemSet="1"><Item id="1">Rarity: NORMAL
Test Dagger
Implicits: 0
${extra.item ?? ''}</Item><Item id="2">Rarity: NORMAL
Swap Dagger
Implicits: 0</Item>
<ItemSet id="1" weaponSet="1"><Slot name="Weapon 1" itemId="1"/><Slot name="Weapon 1 Swap" itemId="2"/></ItemSet></Items>
<Config activeConfigSet="1"><ConfigSet id="1"><Placeholder name="enemyEvasion" number="1175"/>${extra.config ?? ''}</ConfigSet></Config>
</PathOfBuilding2>`)
const first = (s: ReturnType<typeof snap>) => buildSkillInputs(s, data)[0]!

describe('hit chance', () => {
  it('is PoB’s accuracy against evasion, rounded, between 5 and 100', () => {
    expect(hitChance(1175, 342)).toBe(62)
    expect(hitChance(1175, 218)).toBe(48)
    expect(hitChance(1175, 5000)).toBe(100)
    expect(hitChance(1175, 0)).toBe(5)
    expect(hitChance(1175, -1)).toBe(5)
    expect(hitChance(0, 0)).toBe(100)
  })
  it('loses accuracy from 20 to 90 units, up to 90%', () => {
    expect(accuracyAt(1000, 10)).toBe(1000)
    expect(accuracyAt(1000, 55)).toBe(550)
    expect(accuracyAt(1010, 200)).toBe(100)
  })
  it('scales the DPS, and a crit needs a second roll', () => {
    const out = calcPass(first(snap(group('', gem('Stab')))).input!)
    expect(out.HitChance).toBe(62)
    expect(out.CritChance).toBeCloseTo(6.2)
    expect(out.TotalDPS).toBeCloseTo(100 * 1.062 * 0.62)
  })
  it('is 100 when hits can’t be evaded', () => {
    expect(calcPass(first(snap(group('', gem('Stab')), { item: 'Your Hits can\'t be Evaded' })).input!).HitChance).toBe(100)
  })
  it('is 100 for a skill that always hits, crits included', () => {
    const out = calcPass(first(snap(group('', gem('Sure Stab')))).input!)
    expect([out.HitChance, out.CritChance]).toEqual([100, 10])
  })
  it('stays 100, and is reported, when the code has no accuracy', () => {
    const s = first(snap(group('', gem('Stab')), { stats: '' }))
    expect(calcPass(s.input!).HitChance).toBe(100)
    expect(s.unread.join()).toContain('Accuracy')
  })
})

describe('the weapon set a group is used with', () => {
  it('takes the weapon and the tree nodes of the first set the group is allowed in', () => {
    const [a, b] = buildSkillInputs(snap(group('', gem('Stab')) + group('set1="false" set2="true"', gem('Stab'))), data)
    expect(a!.input!.weapon!.min.physical).toBe(100)
    expect(a!.input!.mods).toHaveLength(0)
    expect(b!.group).toBe(2)
    expect(b!.input!.weapon!.min.physical).toBe(300)
    expect(b!.input!.mods.map((m) => m.text)).toEqual(['50% increased Attack Damage'])
  })
})

describe('traps', () => {
  it('uses the trap’s hit, not the throw: its multiplier and conversion, no cooldown', () => {
    const { skill } = first(snap(group('', gem('Test Trap')))).input!
    expect(skill).toMatchObject({ baseMultiplier: 2, area: true, conversion: [['physical', 'fire', 100]] })
    expect(skill.cooldown).toBeUndefined()
  })
  it('does not estimate a trap whose hit deals no damage', () => {
    const row = data.skillLevels['Test Trap']!
    const cloud = { ...data, skillLevels: { ...data.skillLevels, 'Test Trap': { ...row, hit: { ...row.hit!, flags: ['attack', 'fakeHit'] } } } }
    expect(buildSkillInputs(snap(group('', gem('Test Trap'))), cloud)[0]).toMatchObject({ input: null, reason: 'Not estimated: this trap has no hit damage' })
  })
  it('takes projectile damage only when the hit itself is a projectile, whatever the throw is', () => {
    const thrown = { ...data, skillTypes: { ...data.skillTypes, 'Test Trap': ['Attack', 'ThrowsTrap', 'Projectile'] } }
    expect(buildSkillInputs(snap(group('', gem('Test Trap'))), thrown)[0]!.input!.skill.projectile).toBe(false)
  })
  it('reports a trap damage or crit line it can’t read', () => {
    expect(parseModLine('40% increased Critical Damage Bonus with Traps')).toBeNull()
    expect(parseModLine('First Trap: 50% increased Damage')).toBeNull()
    expect(parseModLine('10% reduced Trap Detonation Time')).toEqual([])
  })
  it('reads trap levels and trap damage, for traps only', () => {
    const item = '+2 to Level of all Trap Skills\n40% increased Trap Damage'
    const [trap, stab] = buildSkillInputs(snap(group('', gem('Test Trap')) + group('', gem('Stab')), { item }), data)
    expect(trap!.gemLevel).toBe(3)
    expect(trap!.input!.skill.baseMultiplier).toBe(4)
    expect(stab!.gemLevel).toBe(1)
    const plain = buildSkillInputs(snap(group('', gem('Stab'))), data)[0]!
    expect(calcPass(stab!.input!).AverageHit).toBeCloseTo(calcPass(plain.input!).AverageHit!)
    expect(parseModLine('+1 to Level of all Trap Skill Gems')).toMatchObject([{ kind: 'skillLevel', value: 1, skillType: 'ThrowsTrap' }])
  })
})

describe('exposure', () => {
  it('reports a support that changes its size, which is not read', () => {
    const potent = { ...data, supports: [...data.supports, { name: 'Potent Exposure', unmapped: [], effects: [{ stat: 'exposure_effect_+%', value: 30, mods: [] }] }] }
    const unread = (...gems: string[]) => buildSkillInputs(snap(group('', gem('Stab')) + group('', ...gems)), potent)[0]!.unread
    expect(unread(gem('Frost Bomb'), gem('Potent Exposure', 'SupportPotentExposurePlayer'))).toContain('Potent Exposure (group 2): changes the exposure effect')
    expect(unread(gem('Frost Bomb'))).toEqual([])
  })
  const groups = group('', gem('Stab')) + group('', gem('Frost Bomb'))
  const resist = (config = '', g = groups) => first(snap(g, { config })).input!.enemy.resist
  it('lowers elemental resistance by half its size on a boss, PoB’s default enemy', () => {
    expect(resist()).toEqual({ physical: 0, lightning: 35, cold: 35, fire: 35, chaos: 0 })
  })
  it('is whole on a normal enemy, and off when the skill is', () => {
    expect(resist('<Input name="enemyIsBoss" string="None"/>').fire).toBe(20)
    expect(resist('', groups.replace(/enabled="true" >(?=<Gem nameSpec="Frost)/, 'enabled="false" >')).fire).toBe(50)
  })
})

it('a damage-over-time support does not raise a hit', () => {
  expect(first(snap(group('', gem('Stab'), gem('Affliction', 'SupportAffliction')))).input!.mods).toHaveLength(0)
})
