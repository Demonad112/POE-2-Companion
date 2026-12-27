/** STATE item 16, phase 2: attacks made with the shield (PoB's `shieldAttack` flag), and the lines that scale them. */

import { describe, expect, it } from 'vitest'
import { buildSkillInputs, type OffenceData } from '../src/offence/input.js'
import { calcPass } from '../src/offence/pass.js'
import { parseModLine } from '../src/offence/parse.js'
import { readPobSnapshot } from '../src/pob/snapshot.js'

const wallTypes = ['Area', 'Attack', 'Melee', 'NonWeaponAttack', 'RequiresShield']
const data: OffenceData = {
  bases: {
    'Test Mace': { type: 'One Hand Mace', weapon: { AttackRateBase: 1.4, CritChanceBase: 5, PhysicalMin: 1000, PhysicalMax: 1000 } },
    'Test Shield': { type: 'Tower Shield', weapon: null },
    'Test Focus': { type: 'Focus', weapon: null },
  },
  skillLevels: {
    Bash: { castTime: 1, flags: ['attack', 'melee'], constants: [], levels: [[1, 0]] },
    Wall: {
      castTime: 1, flags: ['area', 'attack', 'melee', 'shieldAttack'], constants: [], levels: [[1, 0], [2, 0], [3, 0], [4, 0]],
      shield: { per: 15, of: ['Armour'], levels: [[10, 20, 1, 2, 500, 5], [100, 200, 5, 7, 500, 5], [100, 200, 5, 7, 500, 5], [100, 200, 5, 7, 500, 5]] },
    },
    Throw: {
      castTime: 1, flags: ['area', 'attack', 'projectile', 'shieldAttack'], constants: [], levels: [[1, -20]],
      shield: { per: 15, of: ['Armour', 'Evasion'], levels: [[10, 10, 1, 1, 1000, 5]] },
    },
    Rush: {
      castTime: 1, flags: ['area', 'attack', 'channelRelease', 'melee', 'shieldAttack'], constants: [['base_minimum_channel_time_ms', 1300]], levels: [[1, 0]],
      shield: { per: 15, of: ['Armour'], levels: [[10, 10, 0, 0, 600, 5]] },
    },
    Aftershock: { castTime: 0, flags: ['area', 'attack', 'melee', 'shieldAttack'], constants: [], levels: [[1, 0]] },
  },
  skillTypes: { Bash: ['Attack', 'Melee'], Wall: wallTypes, Throw: ['Attack', 'Projectile', 'RangedAttack', 'RequiresShield'], Rush: wallTypes, Aftershock: wallTypes },
  supports: [
    { name: 'Heft', unmapped: [], effects: [{ stat: 'heft', value: 30, mods: [{ name: 'MaxPhysicalDamage', type: 'MORE', flags: ['Hit'], conditional: false }] }] },
    {
      name: "Atalui's Bloodletting", unmapped: [],
      effects: [{ stat: 'gain_%_of_damage_as_physical_per_20_life_cost_up_to_40_%', value: 2, mods: [{ name: 'DamageGainAsPhysical', type: 'BASE', flags: [], conditional: true, conditions: [], tags: [{ type: 'PerStat' }] }] }],
    },
  ],
  treeNodes: {},
}

const gem = (name: string, id = `${name}Player`, attrs = '') => `<Gem nameSpec="${name}" skillId="${id}" level="1" quality="0" enabled="true" ${attrs}/>`
const group = (...gems: string[]) => `<Skill enabled="true">${gems.join('')}</Skill>`
const SHIELD = 'Rarity: NORMAL\nTest Shield\nArmour: 164\nEvasion: 40\nImplicits: 0'
const snap = (groups: string, o: { mace?: string | null; off?: string; ring?: string; stats?: string; config?: string } = {}) =>
  readPobSnapshot(`<PathOfBuilding2>
<Build level="90" mainSocketGroup="1"><PlayerStat stat="OffHandAccuracy" value="342"/>${o.stats ?? ''}</Build>
<Skills activeSkillSet="1"><SkillSet id="1">${groups}</SkillSet></Skills>
<Tree activeSpec="1"><Spec nodes=""/></Tree>
<Items activeItemSet="1"><Item id="1">Rarity: NORMAL
Test Mace
Implicits: 0
${o.mace ?? ''}</Item><Item id="2">${o.off ?? SHIELD}</Item><Item id="3">Rarity: RARE
X
Ring
Implicits: 0
${o.ring ?? ''}</Item>
<ItemSet id="1">${o.mace === null ? '' : '<Slot name="Weapon 1" itemId="1"/>'}<Slot name="Weapon 2" itemId="2"/><Slot name="Ring 1" itemId="3"/></ItemSet></Items>
<Config activeConfigSet="1"><ConfigSet id="1">${o.config ?? ''}</ConfigSet></Config>
</PathOfBuilding2>`)
const first = (s: ReturnType<typeof snap>) => buildSkillInputs(s, data)[0]!
const run = (s: ReturnType<typeof snap>) => calcPass(first(s).input!)

describe('the shield as the weapon', () => {
  it('uses the skill level’s damage plus damage per whole 15 armour, its attack time and crit, not the main hand', () => {
    const { input } = first(snap(group(gem('Wall'))))
    // floor(164 / 15) = 10.
    expect(input!.weapon).toMatchObject({ min: { physical: 20 }, max: { physical: 40 }, critChance: 5, attackRate: 2 })
    const out = calcPass(input!)
    expect(out.AverageHit).toBe(30)
    expect(out.Speed).toBeCloseTo(2)
  })
  it('counts armour and evasion together when the skill does', () => {
    // floor((164 + 40) / 15) = 13; a 1 s attack, 20% slower.
    const { input } = first(snap(group(gem('Throw'))))
    expect(input!.weapon!.min.physical).toBe(23)
    expect(input!.skill).toMatchObject({ projectile: true, melee: false, area: true })
    expect(calcPass(input!).Speed).toBeCloseTo(0.8)
  })
  it('works without a main-hand weapon, and leaves main-hand attacks alone', () => {
    expect(run(snap(group(gem('Wall')), { mace: null })).AverageHit).toBe(30)
    expect(first(snap(group(gem('Bash')))).input!.weapon!.min.physical).toBe(1000)
  })
  it('takes no main-hand-only lines', () => {
    const { mods } = first(snap(group(gem('Wall')), { mace: 'Attacks with this Weapon Penetrate 15% Elemental Resistances\nGain 20% of Damage as Extra Fire Damage' })).input!
    expect(mods.map((m) => m.text)).toEqual(['Gain 20% of Damage as Extra Fire Damage'])
  })
  it('is not estimated without a shield, or when another skill triggers it', () => {
    expect(first(snap(group(gem('Wall')), { off: 'Rarity: NORMAL\nTest Focus\nImplicits: 0' }))).toMatchObject({ input: null, reason: 'Not estimated: this skill needs a shield' })
    expect(first(snap(group(gem('Aftershock'))))).toMatchObject({ input: null, reason: 'Not estimated: another skill triggers this one' })
  })
  it('uses the off-hand accuracy', () => {
    const s = first(snap(group(gem('Wall')), { config: '<Placeholder name="enemyEvasion" number="1175"/>' }))
    expect(calcPass(s.input!).HitChance).toBe(62)
    expect(s.unread.join()).not.toContain('Accuracy')
  })
  it('reports a shield whose armour the code does not state', () => {
    expect(first(snap(group(gem('Wall')), { off: 'Rarity: NORMAL\nTest Shield\nImplicits: 0' })).unread.join()).toContain('Shield: no armour')
  })
  it('hits no faster than the minimum channel time', () => {
    const out = run(snap(group(gem('Rush'))))
    expect(out.Speed).toBeCloseTo(1 / 0.6)
    expect(out.TotalDPS).toBeCloseTo(out.AverageDamage! / 1.3)
  })
})

describe('levels', () => {
  it('adds levels for one named skill, and a corruption’s level', () => {
    const ring = '+2 to Level of all Wall Skills'
    expect(first(snap(group(gem('Wall')), { ring })).gemLevel).toBe(3)
    expect(first(snap(group(gem('Rush')), { ring })).gemLevel).toBe(1)
    expect(first(snap(group(gem('Wall', 'WallPlayer', 'corruptLevel="1"')))).gemLevel).toBe(2)
  })
  it('keeps a line about a kind of skill whole, even when a skill has that name', () => {
    const named = { ...data, skillTypes: { ...data.skillTypes, Melee: ['Attack', 'Melee'] } }
    expect(buildSkillInputs(snap(group(gem('Wall')), { ring: '+2 to Level of all Melee Skills' }), named)[0]!.gemLevel).toBe(3)
  })
  it('reports levels for a skill it does not know', () => {
    expect(first(snap(group(gem('Wall')), { ring: '+2 to Level of all Unheard Of Skills' })).unread).toContain('+2 to Level of all Unheard Of Skills')
  })
})

describe('never dealing critical hits', () => {
  it('rolls no crit, whatever raises the chance', () => {
    const out = run(snap(group(gem('Bash')), { ring: 'Never deal Critical Hits\n+50% to Critical Hit Chance\nInevitable Critical Hits' }))
    expect(out.CritChance).toBe(0)
    expect(out.AverageDamage).toBe(out.AverageHit)
  })
  it('can be for attacks or spells only', () => {
    expect(parseModLine('Never deal Critical Hits with Spells')).toMatchObject([{ flag: 'NeverCrit', scope: 'spell' }])
    expect(run(snap(group(gem('Bash')), { ring: 'Never deal Critical Hits with Spells' })).CritChance).toBeCloseTo(5)
  })
})

describe('lines that scale with the shield or the enemy', () => {
  const hit = (ring: string, config = '', off?: string) => run(snap(group(gem('Wall')), { ring, config, ...(off ? { off } : {}) })).AverageHit!
  it('attack damage per whole 75 armour and evasion on the shield', () => {
    // floor((164 + 40) / 75) = 2; armour alone also 2, evasion alone 0.
    expect(hit('4% increased Attack Damage per 75 Item Armour and Evasion on Equipped Shield')).toBeCloseTo(30 * 1.08)
    expect(hit('4% increased Attack Damage per 75 Item Evasion on Equipped Shield')).toBe(30)
  })
  it('damage while holding a shield', () => {
    expect(hit('Attack Skills deal 10% increased Damage while holding a Shield')).toBeCloseTo(33)
    const bash = (off?: string) => run(snap(group(gem('Bash')), { ring: '10% increased Attack Damage while holding a Shield', ...(off ? { off } : {}) })).AverageHit!
    expect(bash()).toBeCloseTo(1100)
    expect(bash('Rarity: NORMAL\nTest Focus\nImplicits: 0')).toBe(1000)
  })
  it('hits against burning enemies: burning or ignited in the config', () => {
    const line = '14% increased Damage with Hits against Burning Enemies'
    expect(hit(line)).toBe(30)
    expect(hit(line, '<Input name="conditionEnemyBurning" boolean="true"/>')).toBeCloseTo(34.2)
    expect(hit(line, '<Input name="conditionEnemyIgnited" boolean="true"/>')).toBeCloseTo(34.2)
  })
  it('hits against frozen enemies: not when the enemy is only chilled', () => {
    const line = '50% increased Damage with Hits against Frozen Enemies'
    expect(hit(line, '<Input name="conditionEnemyChilled" boolean="true"/>')).toBe(30)
    expect(hit(line, '<Input name="conditionEnemyFrozen" boolean="true"/>')).toBeCloseTo(45)
  })
  it('hits on targets within a distance', () => {
    const line = '40% increased Melee Damage with Hits on targets within 2 metres'
    expect(hit(line)).toBeCloseTo(42)
    expect(hit(line, '<Input name="enemyDistance" number="25"/>')).toBe(30)
  })
})

describe('supports', () => {
  it('Heft raises only the maximum physical damage', () => {
    // 20 to 40 becomes 20 to 52.
    expect(run(snap(group(gem('Wall'), gem('Heft', 'SupportHeft')))).AverageHit).toBeCloseTo(36)
  })
  it("Atalui's Bloodletting gains 2% per whole 20 life the main skill costs, 40% at most", () => {
    const s = (cost: string) => first(snap(group(gem('Wall'), gem("Atalui's Bloodletting", 'SupportAtalui')), { stats: cost }))
    const avg = (n: number) => calcPass(s(`<PlayerStat stat="LifeCost" value="${n}"/>`).input!).AverageHit
    expect(avg(309)).toBeCloseTo(30 * 1.3)
    expect(avg(5000)).toBeCloseTo(30 * 1.4)
    expect(s('').unread.join()).toContain("Atalui's Bloodletting")
  })
  it('reports it for a skill whose life cost the code does not save', () => {
    const groups = group(gem('Bash')) + group(gem('Wall'), gem("Atalui's Bloodletting", 'SupportAtalui'))
    const second = buildSkillInputs(snap(groups, { stats: '<PlayerStat stat="LifeCost" value="309"/>' }), data)[1]!
    expect(second.input!.mods).toEqual([])
    expect(second.unread.join()).toContain("Atalui's Bloodletting")
  })
})
