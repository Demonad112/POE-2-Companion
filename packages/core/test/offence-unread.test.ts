/** #269: lines PoB counts towards an attack that core doesn't read are reported (`null`), not dropped as "no effect". */

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { estimateOffence, type OffenceData } from '../src/offence/index.js'
import { parseModLine } from '../src/offence/parse.js'
import { readPobSnapshotFromCode } from '../src/pob/export.js'

const REPORTED: Record<string, string[]> = {
  slams: [
    '10% Surpassing chance for Empowered Slams to cause an Aftershock',
    '10% Surpassing chance for Shapeshift Slam Skills you use yourself to cause an Aftershock',
    'Every second Slam Skill you use yourself is Ancestrally Boosted',
  ],
  'Rage effect': ['No Rage effect', '2% increased Rage effect per Buried Blade in your Presence'],
  'warcries and Empowered Attacks': [
    '25% increased Warcry Cooldown Recovery Rate',
    '10% increased total Power counted by Warcries',
    'Warcries have a minimum of 10 Power',
    'Warcries Empower an additional Attack',
    'Warcries have 15% chance to Empower 3 additional Attacks',
    'All Attacks count as Empowered Attacks',
    'Cannot use Warcries',
  ],
  Affinities: ['Grants Moderate Berserk Affinity'],
  'enemy resistance and exposure': [
    '20% increased Exposure Effect',
    'Critical Hits Ignore Enemy Monster Lightning Resistance',
    'Critical Hits ignore non-negative Enemy Monster Elemental Resistances',
    'Enemies Frozen by you have -8% to Cold Resistance',
    'Enemies Ignited or Chilled by you have -10% to Elemental Resistances',
    'Enemies in your Presence have Exposure',
    'Enemies in your Presence have Lightning Resistance equal to yours',
    'Enemies you Curse have -3% to Chaos Resistance',
    'Exposure you inflict lowers Resistances by an additional 5%',
    'Hits have 15% chance to treat Enemy Monster Elemental Resistance values as inverted',
    'Hits ignore non-negative Elemental Resistances of Frozen Enemies',
    'Inflict Elemental Exposure on Hit, lowering Total Elemental Resistances by 20%',
    'You can Break Enemy Armour to below 0',
  ],
  'enemies that take more': [
    'Crushes Enemies on Hit',
    'Enemies Chilled by your Hits increase damage taken by Chill Magnitude',
    'Enemies take 10% increased Damage for each Elemental Ailment type among',
    'Enemies you Curse take 10% increased Damage',
    'Enemies you Electrocute have 20% increased Damage taken',
    'Gain 1 Dark Whisper every second there is a Cursed Enemy in your Presence',
    'Permanently Intimidate enemies on Block',
    'Boosted Skills have a 50% chance to Intimidate on hit',
    'Enemies are Intimidated for 4 seconds when you Immobilise them',
  ],
  'Onslaught and Unholy Might': [
    'Onslaught',
    'You gain Onslaught for 4 seconds on Kill',
    '10% chance to gain Onslaught on Killing Hits with this Weapon',
    'You have Unholy Might',
    'While you are not on Low Mana, you and Allies in your Presence have Unholy Might',
  ],
  'player bonuses that name a totem or minion': [
    '5% increased Attack Damage for each Minion in your Presence, up to a maximum of 80%',
    '10% increased Attack Damage per Summoned Totem in your Presence',
    '8% increased Attack Speed while you have a Totem',
    "8% increased Attack and Cast Speed if you've summoned a Totem Recently",
    '10% increased Damage per Minion',
    '40% increased Spell Damage if a Minion has been killed Recently',
    'Gain 10% of Damage as Extra Cold Damage while you have a Totem',
  ],
  'effect of gear and small passives': [
    '20% increased bonuses gained from Equipped Quiver',
    '25% increased bonuses gained from Equipped Rings and Amulets',
    '30% increased bonuses gained from left Equipped Ring',
    '50% increased effect of Small Passive Skills',
  ],
  'increases that also apply': [
    'Increases and Reductions to Minion Attack Speed also affect you',
    'Increases and Reductions to Minion Damage also affect you',
    'Increases and Reductions to Companion Damage also apply to you',
    'Increases and Reductions to Projectile Speed also apply to Damage with Bows',
    'Increases and Reductions to Spell damage also apply to Attacks',
  ],
  'one or two sources each': [
    'Grenades have 15% chance to activate a second time',
    'Always deals Critical Hits against Heavy Stunned Enemies',
    'Damage with Hits is Lucky against Heavy Stunned Enemies',
    'Projectiles deal 75% increased Damage against Heavy Stunned Enemies',
    'Deal 20% more Damage for 8 seconds when you are Hit by an Enemy when on Low Life',
    'Socketed Gems deal 30% more Damage while on Low Life',
    'Gain 1% of damage as Fire damage per 1% Chance to Block',
    'Skills gain 1% of Damage as Chaos Damage per 3 Life Cost',
    'Gain additional Critical Hit Chance equal to 25% of excess chance to Hit with Attacks',
    'Gain the benefits of Bonded modifiers on Runes and Idols',
    'Gem Quality grants Socketed Skills an additional effect',
    'Iron Grip',
    'Iron Will',
    'Pain Attunement',
    'You are Blind',
  ],
}

/** About a minion, a totem, an ally or the player's own defence; or left out on purpose (`docs/plans/silent-offence/README.md`). */
const STILL_NOTHING = [
  'Companions in your Presence have Onslaught while you are Shapeshifted',
  'Companions have 50% chance to gain Onslaught on Kill',
  'Your Totems grant Onslaught to allies in their Presence if they have been Summoned for 4 seconds',
  '30% increased Evasion Rating during Onslaught',
  'Minions have Unholy Might',
  'Attacks used by Totems have 6% increased Attack Speed',
  'Spells Cast by Totems have 5% increased Cast Speed',
  '20% increased Totem Damage',
  '20% increased Totem Placement speed',
  'Minions deal 20% increased Damage',
  '25% of Armour also applies to Elemental Damage while you have a Totem',
  "10% of Damage from Hits is taken from your nearest Totem's Life before you",
  'Hits against you have 50% reduced Critical Damage Bonus while you have a Totem',
  '10% increased Movement Speed while you have a Totem',
  '+10% to Cold Resistance while you have a Totem',
  'Recover 2% of maximum Life and Mana when you use a Warcry',
  'Grants Skill: Level 11 Intimidating Cry',
  'Trigger Level 20 Intimidating Cry on Hit',
  'Immune to Exposure',
  'Gain 3 Rage on Melee Hit',
  '+5 to Maximum Rage',
  '20% increased Accuracy Rating',
  '20% increased Blind Effect',
  '20% increased Magnitude of Shock you inflict',
  '20% increased Curse Magnitudes',
  '20% increased Life Cost of Skills',
]

describe('lines core does not read are reported', () => {
  it.each(Object.entries(REPORTED))('%s', (_, lines) => {
    expect(lines.filter((l) => parseModLine(l) !== null)).toEqual([])
  })
  it('a line about a minion, a totem or defence still counts as nothing', () => {
    expect(STILL_NOTHING.filter((l) => parseModLine(l)?.length !== 0)).toEqual([])
  })
})

describe('the Smith of Kitava code', () => {
  it('lists its Warcry and Affinity lines', async () => {
    const gen = (f: string) => JSON.parse(readFileSync(new URL(`../../data/generated/${f}.json`, import.meta.url), 'utf8'))
    const [skills, levels] = [gen('pob-skills'), gen('skill-levels')]
    const data: OffenceData = { bases: gen('bases').bases, skillLevels: levels.actives, exposure: levels.exposure, skillTypes: skills.actives, supports: skills.supports, treeNodes: gen('passive-tree').nodes }
    const code = readFileSync(new URL('./reference/poe2db-smith-of-kitava-shield-wall-99/code.txt', import.meta.url), 'utf8').trim()
    const rows = estimateOffence(await readPobSnapshotFromCode(code), data).skills
    const wall = rows.find((r) => r.name === 'Shield Wall')!
    expect(wall.unread.filter((l) => /warcr|affinity/i.test(l))).toMatchInlineSnapshot(`
      [
        "21% increased Warcry Cooldown Recovery Rate",
        "Warcries Empower an additional Attack",
        "10% increased Warcry Cooldown Recovery Rate",
        "Grants Lesser Impact Affinity",
        "Grants Moderate Berserk Affinity",
        "Grants Greater Resilience Affinity",
      ]
    `)
  })
})
