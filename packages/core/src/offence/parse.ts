/**
 * Text → modifiers for the damage mini-calc (Batch 3).
 *
 * `parseModLine` reads one mod line (an item line, a passive-node line, a gem constant) into typed modifiers. The
 * contract is strict, like the rest of the code analysis:
 *   - a line that carries no offence effect (life, armour, resistances, movement, charms, minions, ...) is `[]`;
 *   - a line that touches damage, crit or speed and is read in full is its modifiers;
 *   - a line that touches damage, crit or speed and is NOT read in full is `null`, so the calc lists it as "not read"
 *     and the estimate is labelled as built without it. Nothing is guessed.
 *
 * Pure: no data, no I/O.
 */

export type DamageType = 'physical' | 'fire' | 'cold' | 'lightning' | 'chaos'
export const DAMAGE_TYPES: readonly DamageType[] = ['physical', 'lightning', 'cold', 'fire', 'chaos']
export const ELEMENTS: readonly DamageType[] = ['lightning', 'cold', 'fire']

/** What a modifier needs of the skill: `attack`/`spell` from its types, `skill` for both. */
export type Scope = 'attack' | 'spell' | 'skill'

export type ModKind =
  /** `value`% increased (negative: reduced), summed. */
  | 'inc'
  /** `value`% more, multiplied. */
  | 'more'
  /** A flat number added to a stat (crit chance points). */
  | 'base'
  /** `value`-`max` damage added; `global` when it comes off the skill, not the weapon. */
  | 'add'
  /** Gain `value`% of damage as extra `to` damage. */
  | 'gain'
  /** Damage penetrates `value`% of the `dmg` resistance. */
  | 'pen'
  /** `+value` to the level of the skills in `scope`. */
  | 'skillLevel'
  /** `+value`% to the quality of every active skill gem (PoB's GemProperty quality). */
  | 'quality'
  /** A boolean flag (PoB `flag(...)`), named by `Mod.flag`. Read by the pass, never summed. */
  | 'flag'

export type StatName = 'damage' | 'maxDamage' | 'critChance' | 'critBonus' | 'speed' | 'added' | 'cooldownRecovery' | 'fullyBrokenEffect'
  /** Crossbows: reload speed (inc, more), and the base clip size, chance to keep a bolt and chance of an instant reload. */
  | 'reloadSpeed' | 'bolts' | 'noConsume' | 'instantReload'
  /** Slams: percent chance of an Aftershock, which repeats the hit; past 100 it is more than one. */
  | 'aftershockChance'

export interface Mod {
  kind: ModKind
  stat?: StatName
  /** For `kind: 'flag'`: the PoB flag name. */
  flag?: string
  value: number
  /** Upper bound of an `add`. */
  max?: number
  /** The damage type an `inc`/`add`/`pen` is about; `elemental` covers the three elements. Absent: all damage. */
  dmg?: DamageType | 'elemental'
  /** The type a `gain` adds. */
  to?: DamageType
  /** The type a `gain` copies from; absent: all damage. */
  from?: DamageType
  scope?: Scope
  /** Needs a melee / area skill. */
  melee?: true
  area?: true
  projectile?: true
  /** Needs this weapon class: PoB's base type (`Quarterstaff`, `Spear`, ...), without its "One Hand" or "Two Hand". */
  weapon?: string
  /** True for added damage that is not on a weapon. */
  global?: true
  /** `value` per whole `div` (default 1) of this counter, up to `limit` total ("8% increased Damage per Combo consumed, up to 40%"). */
  per?: { counter: string; limit?: number; div?: number }
  /** Needs a skill of this PoB type (the combo mod applies to combo-stacking skills only). */
  skillType?: string
  /** For `skillLevel`: the one skill it raises, by name. */
  skill?: string
  /** Only for hits with the weapon the line is on. */
  thisWeapon?: true
  /** Needs the enemy within this many units. */
  within?: number
  /** The condition key it needs (see `CONDITION_KEYS`), when the text says "if/while/against". */
  when?: string
  /** The line this came from. */
  text: string
}

const WEAPONS: Record<string, string> = {
  quarterstaves: 'Quarterstaff', quarterstaff: 'Quarterstaff', staves: 'Staff', spears: 'Spear', maces: 'Mace', bows: 'Bow',
  crossbows: 'Crossbow', swords: 'Sword', axes: 'Axe', daggers: 'Dagger', claws: 'Claw', flails: 'Flail', sceptres: 'Sceptre',
}

/** Condition text → key. A key is active when the build's config sets it (`CONFIG_CONDITIONS`), else it is off. */
export const CONDITION_KEYS: [RegExp, string][] = [
  [/dealt a critical hit (?:in the past \w+ seconds?|recently)|you have crit recently|crit recently/i, 'critRecently'],
  [/dealt a non-critical hit recently|non-critical hit recently/i, 'nonCritRecently'],
  [/consumed an? power charge (?:recently|in the past \d+ seconds?)/i, 'consumedPowerCharge'],
  [/consumed an? frenzy charge (?:recently|in the past \d+ seconds?)/i, 'consumedFrenzyCharge'],
  [/consumed an? endurance charge (?:recently|in the past \d+ seconds?)/i, 'consumedEnduranceCharge'],
  [/used a life flask (?:recently|in the past \d+ seconds?)/i, 'usedLifeFlask'],
  [/used a mana flask (?:recently|in the past \d+ seconds?)/i, 'usedManaFlask'],
  [/used a flask (?:recently|in the past \d+ seconds?)/i, 'usedFlask'],
  [/while wielding a martial weapon/i, 'martialWeapon'],
  [/chilled an enemy recently/i, 'chilledRecently'],
  [/shocked an enemy recently/i, 'shockedRecently'],
  [/frozen an enemy recently/i, 'frozenRecently'],
  [/ignited an enemy recently/i, 'ignitedRecently'],
  [/against dazed enemies/i, 'enemyDazed'],
  [/against chilled enemies/i, 'enemyChilled'],
  [/against frozen enemies/i, 'enemyFrozen'],
  [/against shocked enemies/i, 'enemyShocked'],
  [/against ignited enemies/i, 'enemyIgnited'],
  [/against burning enemies/i, 'enemyBurning'],
  [/against bleeding enemies/i, 'enemyBleeding'],
  [/against enemies on full life/i, 'enemyFullLife'],
  [/against rare or unique enemies/i, 'enemyRareOrUnique'],
  [/at maximum power charges|with maximum power charges|per power charge/i, 'powerCharges'],
  [/while affected by herald of thunder/i, 'heraldThunder'],
  [/while affected by herald of ice/i, 'heraldIce'],
  [/while affected by herald of ash/i, 'heraldAsh'],
  [/while affected by a herald|while affected by herald/i, 'herald'],
  [/while holding a shield/i, 'usingShield'],
  [/hit recently/i, 'hitRecently'],
]

function condition(text: string): string | undefined {
  for (const [re, key] of CONDITION_KEYS) if (re.test(text)) return key
  return undefined
}

/** A line is about offence when it names one of these; then it must be read in full or reported. */
const OFFENCE_HINT = /damage|critical|speed|penetrat|as extra|^adds \d|level of all|quality of all skills|^legacy of/i
/** ...unless it is about the defence side, the minions, or something else the calc never reads. */
const NOT_OFFENCE =
  /movement speed|projectile speed|recovery|damage taken|taken as|damage reduction|reduction|from hits|minion|totem|trap|mine\b|charm|flask|leech|recoup|stun|ailment|thorns|reflect|per second|mana cost|accuracy|armour|evasion|energy shield|resistance|resistances(?! penet)|life|mana|spirit|daze on hit|knocks? back|chance to|duration|area of effect|skill effect|cooldown|rarity|charge|aura|curse|buff|warcry|banner|companion|reservation|regenerat/i

/**
 * Lines PoB counts towards an attack that core doesn't read, and that the filters below would drop as "no offence effect".
 * Most need something core has no figure for: a warcry's uptime, an ailment or curse on the enemy, other lines' totals.
 */
const NOT_READ: readonly RegExp[] = [
  // Slams
  /surpassing chance for (?:empowered slams|shapeshift slam skills) .*aftershock/i,
  /^every second slam skill you use yourself is ancestrally boosted$/i,
  // Rage. The other Rage lines are in the code's saved `Rage` stat.
  /^no rage effect$|increased rage effect\b/i,
  // Warcries, and the attacks they empower
  /warcry cooldown recovery rate|total power counted by warcries|warcries have a minimum of \d+ power|^cannot use warcries$/i,
  /^warcries .*\bempower (?:an|\d+) additional attacks?|^all attacks count as empowered attacks$/i,
  // Affinities: each bonus needs a number of items with the Affinity's tag, which the code doesn't carry.
  /^grants .+ affinity$/i,
  // Enemy resistance and exposure
  /increased exposure effect|^exposure you inflict lowers|^enemies in your presence have (?:exposure|lightning resistance equal to yours)|^inflict elemental exposure on hit/i,
  /^enemies (?:you curse|(?:frozen|ignited|ignited or chilled) by you) have -\d+% to \w+ resistances?/i,
  /^(?:critical )?hits ignore (?:non-negative )?(?:enemy monster )?(?:elemental|lightning) resistances?|treat enemy monster elemental resistance values as inverted/i,
  /^you can break enemy armour to below/i,
  // Enemies that take more damage. "Enemies in your Presence are Intimidated" has no condition and is still dropped (#265).
  /^crushes enemies on hit$|^enemies chilled by your hits increase damage taken|^enemies take \d+% increased damage for each elemental ailment/i,
  /^enemies you (?:curse take \d+% increased damage|electrocute have \d+% increased damage taken)/i,
  /\bdark whispers?\b/i,
  /^(?!enemies in your presence are|with a )(?!.*intimidating cry).*\bintimidated?\b/i,
  // Onslaught and Unholy Might on the player
  /^onslaught$|^(?:you )?(?:gain|have) onslaught\b|^\d+% chance to gain onslaught\b/i,
  /^(?:you have )?unholy might\b|you and allies in your presence have unholy might|magnitude of unholy might buffs you grant/i,
  // The player's own damage or speed, scaled by or needing a totem or minion
  /^(?:\d+% (?:increased|more) (?!movement|projectile).*\b(?:damage|speed)|gain \d+% of .*\bas extra\b.*|adds \d.*) (?:while you have a (?:totem|bestial minion)|per minion|for each minion in your presence|per summoned totem in your presence|if you've summoned a totem recently|if a minion has been killed recently)\b/i,
  // Lines that scale other lines. "in Radius" is a radius jewel, which core leaves out.
  /bonuses gained from (?:(?:left|right) )?equipped\b|increased effect of small passive skills$/i,
  /^increases and reductions to (?:(?:minion|companion|spell) damage|minion attack speed|projectile speed) also (?:apply|affect)\b/i,
  // One or two sources each
  /^grenades have \d+% chance to activate a second time$/i,
  /^(?:always deals critical hits|damage with hits is lucky|projectiles deal \d+% increased damage) against heavy stunned enemies$/i,
  /^deal \d+% more damage for \d+ seconds when you are hit\b|^socketed gems deal \d+% more damage while on low life$/i,
  /^gain \d+% of damage as fire damage per \d+% chance to block$|^skills gain \d+% of damage as chaos damage per \d+ life cost$/i,
  /^gain additional critical hit chance equal to \d+% of excess chance to hit\b/i,
  /^gain the benefits of bonded modifiers\b|^gem quality grants socketed skills an additional effect$/i,
  /^(?:iron grip|iron will|pain attunement|you are blind)$/i,
]

const TYPE_WORD: Record<string, DamageType | 'elemental'> = {
  physical: 'physical', fire: 'fire', cold: 'cold', lightning: 'lightning', chaos: 'chaos', elemental: 'elemental',
}

function trailing(rest: string): { weapon?: string; when?: string; clean: string } {
  let clean = rest
  let weapon: string | undefined
  const w = /\bwith (quarterstaves|quarterstaff|staves|spears|maces|bows|crossbows|swords|axes|daggers|claws|flails|sceptres)\b/i.exec(clean)
  if (w) {
    weapon = WEAPONS[w[1]!.toLowerCase()]
    clean = clean.replace(w[0], '').trim()
  }
  const when = condition(clean)
  if (when) clean = clean.replace(/\s*(?:if|while|against|when)\b.*$/i, '').trim()
  return { weapon, when, clean }
}

/** `10% increased Attack Area Damage` → damage mod fields from the stat words after the number. */
function statWords(words: string, text: string, kind: 'inc' | 'more', value: number): Mod[] | null {
  const t = trailing(words)
  let w = t.clean.toLowerCase().replace(/\s+/g, ' ').trim()
  const base: Mod = { kind, value, text, ...(t.weapon ? { weapon: t.weapon } : {}), ...(t.when ? { when: t.when } : {}) }
  // PoB: "within 2 metres" is an enemyDistance threshold of 20 units (ModParser.lua:2235-2236).
  const near = / (?:on targets|against enemies) within (\d+) ?m(?:etres?)?$/.exec(w)
  if (near) {
    base.within = Number(near[1]) * 10
    w = w.slice(0, near.index)
  }
  // Only hits are estimated, so "with Hits" limits nothing here.
  w = w.replace(/(damage) with hits$/, '$1')

  if (w === 'critical damage bonus') return [{ ...base, stat: 'critBonus' }]
  if (w === 'critical hit chance') return [{ ...base, stat: 'critChance' }]
  if (w === 'critical hit chance for attacks') return [{ ...base, stat: 'critChance', scope: 'attack' }]
  if (w === 'critical damage bonus for attack damage') return [{ ...base, stat: 'critBonus', scope: 'attack' }]
  if (w === 'critical damage bonus with quarterstaves') return [{ ...base, stat: 'critBonus', weapon: 'Quarterstaff' }]
  if (w === 'attack speed') return [{ ...base, stat: 'speed', scope: 'attack' }]
  if (w === 'skill speed' || w === 'attack and cast speed') return [{ ...base, stat: 'speed', scope: 'skill' }]
  if (w === 'cast speed') return [{ ...base, stat: 'speed', scope: 'spell' }]

  let m = /^(?:(attack|spell|melee|projectile|area|physical|fire|cold|lightning|chaos|elemental)\s+)?(?:(attack|spell)\s+)?(?:(area)\s+)?damage$/.exec(w)
  if (!m) m = /^(attack) (area) damage$/.exec(w) as RegExpExecArray | null
  if (!m) return null
  const out: Mod = { ...base, stat: 'damage' }
  for (const word of m.slice(1).filter(Boolean) as string[]) {
    if (word === 'attack' || word === 'spell') out.scope = word
    else if (word === 'melee') out.melee = true
    else if (word === 'projectile') out.projectile = true
    else if (word === 'area') out.area = true
    else out.dmg = TYPE_WORD[word]!
  }
  return [out]
}

/** The shield's armour and evasion, as the counters `buildSkillInputs` fills. */
const SHIELD_COUNTERS: Record<string, string> = { armour: 'shieldArmour', evasion: 'shieldEvasion', 'armour and evasion': 'shieldArmourAndEvasion' }

export function parseModLine(raw: string): Mod[] | null {
  const text = raw.replace(/\{[^}]*\}/g, '').replace(/\s+/g, ' ').trim()
  if (!text) return []
  let m: RegExpExecArray | null

  // PoE2 1.0 Fully Broken Armour (PoB2 0.25.0 CalcPerform:795): the hit-damage bonus is 25% scaled by "effect of Fully
  // Broken Armour", and three flags widen which types it applies to. These lines mention "damage taken", which the
  // defence filter below would drop unread, so they are matched first.
  if ((m = /^(\d+(?:\.\d+)?)% (increased|reduced) effect of fully broken armour/i.exec(text)))
    return [{ kind: 'inc', stat: 'fullyBrokenEffect', value: m[2]!.toLowerCase() === 'reduced' ? -Number(m[1]) : Number(m[1]), text }]
  if (/^fully broken armour you inflict increases all damage taken from hits instead$/i.test(text))
    return [{ kind: 'flag', flag: 'FullyBrokenArmourIncreasesAllDamageFromHits', value: 1, text }]
  if (/^fully broken armour (?:effects also apply to|you inflict also increases) fire damage taken from hits$/i.test(text))
    return [{ kind: 'flag', flag: 'ArmourBreakFireDamageTaken', value: 1, text }]
  if (/^fully broken armour you inflict also increases cold and lightning damage taken from hits$/i.test(text))
    return [
      { kind: 'flag', flag: 'ArmourBreakColdDamageTaken', value: 1, text },
      { kind: 'flag', flag: 'ArmourBreakLightningDamageTaken', value: 1, text },
    ]

  // Keystone Forced Outcome (PoE2 1.0): PoB ModParser.lua:3521 `["inevitable critical hits"] = { flag("InevitableCriticalHits") }`.
  if (/^inevitable critical hits$/i.test(text)) return [{ kind: 'flag', flag: 'InevitableCriticalHits', value: 1, text }]

  // Resolute Technique and the like: PoB ModParser.lua `flag("CannotBeEvaded")`.
  if (/^(?:your )?hits can't be evaded$/i.test(text)) return [{ kind: 'flag', flag: 'CannotBeEvaded', value: 1, text }]

  // Resolute Technique: PoB ModParser.lua:2493 `flag("NeverCrit")`.
  if ((m = /^never deal critical hits(?: with (attack|spell)s)?$/i.exec(text)))
    return [{ kind: 'flag', flag: 'NeverCrit', value: 1, ...(m[1] ? { scope: m[1].toLowerCase() as Scope } : {}), text }]

  // "4% increased Attack Damage per 75 Item Armour and Evasion on Equipped Shield": PoB ModParser.lua:1690-1693.
  if ((m = /^(.+) per (\d+) (?:item )?(armour|evasion|armour and evasion)(?: rating)? on (?:equipped )?shield$/i.exec(text)) && /damage|critical|speed/i.test(m[1]!)) {
    const per = { counter: SHIELD_COUNTERS[m[3]!.toLowerCase()]!, div: Number(m[2]) }
    return parseModLine(m[1]!)?.map((mod) => ({ ...mod, per, text })) ?? null
  }
  // "Attack Skills deal 10% increased Damage while holding a Shield"
  if ((m = /^attack skills deal (.+)$/i.exec(text))) return parseModLine(m[1]!)?.map((mod) => ({ ...mod, scope: 'attack' as const, text })) ?? null

  // Trap skills and trap damage (PoB's Trap gem tag and KeywordFlag.Trap, set by ThrowsTrap; ModParser.lua "trap damage").
  if ((m = /^\+(\d+) to level of all trap (?:skills|skill gems)$/i.exec(text)))
    return [{ kind: 'skillLevel', value: Number(m[1]), skillType: 'ThrowsTrap', text }]
  if ((m = /^(\d+(?:\.\d+)?)% (increased|reduced|more|less) trap damage$/i.exec(text)))
    return [{ kind: /more|less/i.test(m[2]!) ? 'more' : 'inc', stat: 'damage', value: /reduced|less/i.test(m[2]!) ? -Number(m[1]) : Number(m[1]), skillType: 'ThrowsTrap', text }]

  // Crossbows (PoB ModParser.lua "reload speed", "loads an additional bolt", "to not expend ammunition"). Matched before
  // the filter below, which drops lines that don't name damage, crit or speed.
  if ((m = /^(\d+(?:\.\d+)?)% (increased|reduced) (?:crossbow )?reload speed$/i.exec(text)))
    return [{ kind: 'inc', stat: 'reloadSpeed', value: m[2]!.toLowerCase() === 'reduced' ? -Number(m[1]) : Number(m[1]), scope: 'attack', text }]
  if ((m = /^loads? (an|\d+) additional bolts?$/i.exec(text)))
    return [{ kind: 'base', stat: 'bolts', value: Number(m[1]) || 1, text }]
  if ((m = /^(\d+)% chance when you reload a crossbow to be immediate$/i.exec(text)))
    return [{ kind: 'base', stat: 'instantReload', value: Number(m[1]), text }]
  if ((m = /^bolts fired by crossbow attacks have (\d+)% chance to not expend ammunition( if you've reloaded recently)?$/i.exec(text)))
    return [{ kind: 'base', stat: 'noConsume', value: Number(m[1]), ...(m[2] ? { when: 'reloadedRecently' } : {}), text }]

  // Aftershocks (PoB ModParser.lua `AftershockChance`), matched before the same filter. The Empowered and Shapeshift
  // versions aren't read.
  if ((m = /^(\d+)% surpassing chance for (mace )?slam skills (?:you use yourself )?to cause an aftershock$/i.exec(text)))
    return [{ kind: 'base', stat: 'aftershockChance', value: Number(m[1]), skillType: 'Slam', ...(m[2] ? { weapon: 'Mace' } : {}), text }]
  if (/^slam skills you use yourself cause an additional aftershock$/i.test(text))
    return [{ kind: 'base', stat: 'aftershockChance', value: 100, skillType: 'Slam', text }]

  if (NOT_READ.some((re) => re.test(text))) return null

  // No offence effect: not about damage/crit/speed at all, or about something the calc never reads.
  if (!OFFENCE_HINT.test(text)) return []
  // Traps are estimated, so a trap damage or crit line not read above is reported, not dropped.
  if (/\btraps?\b/i.test(text) && /damage|critical/i.test(text)) return null
  if (NOT_OFFENCE.test(text) && !/penetrat|as extra|^adds \d|level of all|^legacy of/i.test(text) && !/^\d+(?:\.\d+)?% (?:increased|reduced|more|less) .*(?:damage|critical|speed)/i.test(text)) return []
  if (/movement speed|projectile speed|minions?\b|totem|trap|\bmine\b|damage taken|recovery/i.test(text)) return []

  // Mageblood's offence legacies (PoB: CalcPerform `legacies`), at their base effect.
  if ((m = /^legacy of (diamond|silver|sulphur)$/i.exec(text))) {
    const which = m[1]!.toLowerCase()
    if (which === 'diamond') return [{ kind: 'inc', stat: 'critChance', value: 75, text }]
    if (which === 'silver') return [{ kind: 'inc', stat: 'speed', value: 30, scope: 'skill', text }]
    return [{ kind: 'inc', stat: 'damage', value: 60, text }]
  }
  if (/^legacy of /i.test(text)) return []

  // "+3 to Level of all Attack Skills", "+1 to Level of all Melee Skills"
  if ((m = /^\+(\d+) to level of all (attack|melee|spell|projectile) skills$/i.exec(text)))
    return [{ kind: 'skillLevel', value: Number(m[1]), scope: m[2]!.toLowerCase() === 'spell' ? 'spell' : 'attack', ...(m[2]!.toLowerCase() === 'melee' ? { melee: true as const } : {}), ...(m[2]!.toLowerCase() === 'projectile' ? { projectile: true as const } : {}), text }]

  // "+10% to Quality of all Skills": PoB's GemProperty quality on every active skill gem.
  if ((m = /^\+(\d+)% to quality of all skills$/i.exec(text))) return [{ kind: 'quality', value: Number(m[1]), text }]

  // "Adds 78 to 107 Cold Damage", "Adds 14 to 24 Cold damage to Attacks"
  if ((m = /^adds (\d+(?:\.\d+)?) to (\d+(?:\.\d+)?) (physical|fire|cold|lightning|chaos) damage( to attacks)?$/i.exec(text)))
    return [{ kind: 'add', stat: 'added', value: Number(m[1]), max: Number(m[2]), dmg: m[3]!.toLowerCase() as DamageType, ...(m[4] ? { global: true as const, scope: 'attack' as const } : {}), text }]

  // "Gain 9% of Damage as Extra Lightning Damage", "Attacks Gain 22% of Damage as Extra Physical Damage"
  if ((m = /^(attacks )?gain (\d+(?:\.\d+)?)% of (?:(physical|fire|cold|lightning|chaos) )?damage as extra (physical|fire|cold|lightning|chaos) damage$/i.exec(text))) {
    const gain: Mod = { kind: 'gain', value: Number(m[2]), to: m[4]!.toLowerCase() as DamageType, text }
    if (m[1]) gain.scope = 'attack'
    if (m[3]) gain.from = m[3].toLowerCase() as DamageType
    return [gain]
  }
  if ((m = /^gain (\d+(?:\.\d+)?)% of damage as extra damage of all elements$/i.exec(text)))
    return ELEMENTS.map((to) => ({ kind: 'gain' as const, value: Number(m![1]), to, text }))

  // "Damage Penetrates 15% Cold Resistance", "Attacks with this Weapon Penetrate 15% Elemental Resistances"
  if ((m = /^damage penetrates (\d+(?:\.\d+)?)% (fire|cold|lightning|chaos) resistance$/i.exec(text)))
    return [{ kind: 'pen', value: Number(m[1]), dmg: m[2]!.toLowerCase() as DamageType, text }]
  if ((m = /^attacks with this weapon penetrate (\d+(?:\.\d+)?)% elemental resistances$/i.exec(text)))
    return ELEMENTS.map((dmg) => ({ kind: 'pen' as const, value: Number(m![1]), dmg, scope: 'attack' as const, thisWeapon: true as const, text }))

  // "+3.19% to Critical Hit Chance", "Attacks have +1% to Critical Hit Chance"
  if ((m = /^(attacks have )?\+(\d+(?:\.\d+)?)% to critical hit chance$/i.exec(text)))
    return [{ kind: 'base', stat: 'critChance', value: Number(m[2]), ...(m[1] ? { scope: 'attack' as const } : {}), text }]

  // "Skills deal 8% increased Damage per Combo consumed, up to 40%"
  if ((m = /^skills deal (\d+(?:\.\d+)?)% (increased|more) damage per combo consumed, up to (\d+)%$/i.exec(text)))
    return [{ kind: /more/i.test(m[2]!) ? 'more' : 'inc', stat: 'damage', value: Number(m[1]), per: { counter: 'combo', limit: Number(m[3]) }, skillType: 'ComboStacking', text }]

  // "<n>% increased|reduced|more|less <words>"
  if ((m = /^(\d+(?:\.\d+)?)% (increased|reduced|more|less) (.+)$/i.exec(text))) {
    const sign = /reduced|less/i.test(m[2]!) ? -1 : 1
    const kind = /more|less/i.test(m[2]!) ? 'more' : 'inc'
    return statWords(m[3]!, text, kind, sign * Number(m[1]))
  }
  return null
}
