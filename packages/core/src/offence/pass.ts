/**
 * One calculation pass of the mini-calc (Batch 3), mirroring PoB's CalcOffence for an attack: attacks run one pass
 * per hand, everything else one pass. Per-pass values are `output.<Name>`; `combineStat` (combine.ts) merges hands.
 *
 * Steps, in PoB's order: base hit damage → conversion and gain-as → increased and more → enemy resistance and
 * penetration → crit chance and bonus → attack speed → DPS. Output names match PoB's (`TotalDPS`, `AverageHit`,
 * `Speed`, `CritChance`, `CritMultiplier`, `HitChance`, `<Type>HitAverage`).
 *
 * Two weapons of one type run a pass each.
 *
 * Not ported, by contract: ailments and damage over time, minions, totems/mines, triggered skills, spells
 * (their base damage is a per-level table of its own). A trap's hit is an attack to PoB, so it is ported.
 */

import { ModList, type SkillContext } from './modifiers.js'
import { emptyConversion, normaliseConversion, summedBase, zeroTypes, type GainTable, type TypeMap } from './conversion.js'
import { DAMAGE_TYPES, type DamageType, type Mod } from './parse.js'

export interface Weapon {
  /** Weapon class (`Quarterstaff`, `Spear`, ...). */
  type: string
  /** Physical and added damage on the weapon, local mods already applied. */
  min: TypeMap
  max: TypeMap
  /** Base crit chance in percent, with the weapon's own local mods. */
  critChance: number
  /** Attacks per second, with the weapon's own local mods. */
  attackRate: number
  /** A crossbow's reload time in seconds, with its own local mods. */
  reloadTime?: number
}

export interface PassSkill {
  isAttack: boolean
  isSpell: boolean
  melee: boolean
  area: boolean
  projectile: boolean
  /** The gem level's `baseMultiplier` (damage effectiveness of an attack). */
  baseMultiplier: number
  /** The gem level's `attackSpeedMultiplier`, in percent (-25 = 25% slower). */
  attackSpeedMultiplier: number
  castTime: number
  /** Seconds the gem level adds to the weapon's attack time, before the speed modifiers (PoB `additionalAttackTime`). */
  additionalAttackTime?: number
  /** Seconds added to the attack time after the speed modifiers (`total_attack_time_+_ms`), 0 for most skills. */
  extraAttackTime?: number
  /** A channelled skill that hits on release: the shortest time between hits, in seconds. */
  minHitTime?: number
  /** The gem level's cooldown in seconds; absent or 0: none. */
  cooldown?: number
  /** Uses the cooldown stores (the level's storedUses plus added uses); above 1 the cooldown is not tick-rounded. */
  cooldownUses?: number
  /**
   * Seconds between Ancestral Call's boosted strikes (`ancestral_call_spirit_strike_interval_ms` / 1000) when the
   * skill is supported by it; absent otherwise.
   */
  ancestralCallInterval?: number
  /** The skill's PoB types. */
  types?: readonly string[]
  /** The hit can't be evaded, whatever the accuracy. */
  alwaysHits?: boolean
  /** A slam whose hit can't cause Aftershocks (PoB `cannotCauseAftershock`). */
  noAftershock?: boolean
  /** With two weapons it strikes with both at once: twice the damage per attack. */
  doubleHits?: boolean
  /** A crossbow skill that reloads: the bolts its ammunition loads. */
  crossbow?: { bolts: number }
  /** `[from, to, percent]` conversions the skill itself carries. */
  conversion: [DamageType, DamageType, number][]
}

/** The second weapon of the same type: PoB runs one pass per hand, with that hand's weapon and accuracy. */
export interface OffHand {
  weapon: Weapon
  mods: readonly Mod[]
  accuracy?: number
}

export interface PassInput {
  weapon: Weapon | null
  offHand?: OffHand
  skill: PassSkill
  mods: readonly Mod[]
  conds: ReadonlySet<string>
  /** Config counters (`combo`, `rage`, ...). */
  counters?: Readonly<Record<string, number>>
  /** The player's accuracy rating at the enemy's distance; absent: the hit always lands (`HitChance` 100). */
  accuracy?: number
  enemy: {
    /** Enemy evasion rating, rolled against `accuracy`. */
    evasion?: number
    /** Enemy resistance per type, in percent. */
    resist: TypeMap
    /** Increased damage the enemy takes (shock), in percent. */
    takenInc?: number
    /** Enemy armour against physical hits (PoB's `enemyArmour`); 0 or absent: none. */
    armour?: number
    /** Flat enemy physical damage reduction in percent (PoB's `enemyPhysicalReduction`). */
    physicalReduction?: number
    /** Armour is fully broken: hits take 25% (scaled by the effect mods) increased damage, PoB2 0.25.0 CalcPerform:795. */
    fullyBroken?: boolean
    /** Critical Weakness stacks (0-10): +1% total crit chance each, added after increased and more. */
    criticalWeaknessStacks?: number
  }
}

/** PoB2 `data.misc.ServerTickRate`: a single-use cooldown is rounded up to whole server ticks. */
const SERVER_TICK_RATE = 1 / 0.033

/**
 * A skill's cooldown as PoB2's calcSkillCooldown: the base divided by (1 + increased cooldown recovery), rounded up
 * to server ticks unless the skill stores more than one use.
 */
export function skillCooldown(base: number, incRecovery: number, uses = 1): number {
  const cd = base / Math.max(0, 1 + incRecovery / 100)
  return uses > 1 ? cd : Math.ceil(cd * SERVER_TICK_RATE) / SERVER_TICK_RATE
}

/** PoB2 `data.misc.ArmourRatio`: armour mitigates `A / (A + 10 × hit)` of a physical hit (`calcs.armourReductionF`). */
const ARMOUR_RATIO = 10
/** PoB2 `data.monsterConstants["maximum_physical_damage_reduction_%"]`. */
const ENEMY_PHYSICAL_REDUCTION_CAP = 75

/** Percent of a physical hit the enemy mitigates, as PoB2's CalcOffence: armour plus flat reduction, capped. */
export function enemyPhysicalReduction(armour: number, hit: number, flat = 0): number {
  const fromArmour = armour > 0 && hit > 0 ? (armour / (armour + hit * ARMOUR_RATIO)) * 100 : 0
  return Math.min(Math.max(-100, flat + fromArmour), ENEMY_PHYSICAL_REDUCTION_CAP)
}

/** PoB2 `calcs.hitChance` (CalcDefence.lua:33-39): percent, rounded, between 5 and 100. */
export function hitChance(evasion: number, accuracy: number): number {
  if (accuracy < 0) return 5
  if (accuracy + evasion <= 0) return 100
  return Math.max(5, Math.min(100, Math.round(((accuracy * 1.25) / (accuracy + evasion * 0.3)) * 100)))
}

/** PoB2 `data.misc.AccuracyFalloffStart`, `AccuracyFalloffEnd` (units) and `MaxAccuracyRangePenalty` (percent). */
const ACCURACY_FALLOFF = { start: 20, end: 90, penalty: 90 }

/** Accuracy at an enemy `distance` units away: the rating falls linearly between the two falloff distances. */
export function accuracyAt(accuracy: number, distance: number): number {
  const d = Math.max(ACCURACY_FALLOFF.start, Math.min(ACCURACY_FALLOFF.end, distance))
  const lost = ((d - ACCURACY_FALLOFF.start) / (ACCURACY_FALLOFF.end - ACCURACY_FALLOFF.start)) * (ACCURACY_FALLOFF.penalty / 100)
  return Math.floor(accuracy * (1 - lost))
}

export type PassOutput = Record<string, number>

const round2 = (n: number): number => Math.round(n * 100) / 100

/** PoB2 `data.inevitableCritDamageBonusPerReroll` (Data/Misc.lua:521): each Inevitable re-roll's crit bonus change. */
export const INEVITABLE_CRIT_BONUS_PER_REROLL = -50
const cap = (t: DamageType): string => t[0]!.toUpperCase() + t.slice(1)

/**
 * The skill's figures. With two weapons the hands alternate (PoB CalcOffence `combineStat`): the attack rate is the
 * harmonic mean of the two, and damage, hit chance and crit are their averages.
 */
export function calcPass(input: PassInput): PassOutput {
  const { offHand, ...main } = input
  if (!offHand) return handPass(input)
  const a = handPass(main)
  const b = handPass({ ...main, ...offHand })
  const out: PassOutput = {}
  for (const key of Object.keys(a)) out[key] = (a[key]! + b[key]!) / 2
  out.Speed = 2 / (1 / a.Speed! + 1 / b.Speed!)
  // A hand's damage counts as often as it lands, so the two are weighted by their own hit chance.
  const landed = (a.AverageDamage! * a.HitChance! + b.AverageDamage! * b.HitChance!) / 2
  out.AverageDamage = landed / out.HitChance!
  const hitSpeed = input.skill.minHitTime ? Math.min(out.Speed, 1 / input.skill.minHitTime) : out.Speed
  // PoB: a skill that hits with both weapons is "100% more" DPS; its attack rate stays.
  out.TotalDPS = (landed / 100) * hitSpeed * (input.skill.doubleHits ? 2 : 1) * out.AftershockEffect!
  return out
}

function handPass(input: PassInput): PassOutput {
  const { skill, weapon } = input
  const list = new ModList(input.mods)
  const ctx: SkillContext = {
    isAttack: skill.isAttack,
    isSpell: skill.isSpell,
    melee: skill.melee,
    area: skill.area,
    projectile: skill.projectile,
    weapon: weapon?.type,
    conds: input.conds,
    counters: input.counters,
    types: new Set(skill.types ?? []),
  }
  const out: PassOutput = {}

  // 1. Base hit damage: (weapon + added) × the gem level's base multiplier.
  const baseMin = zeroTypes()
  const baseMax = zeroTypes()
  for (const t of DAMAGE_TYPES) {
    const added = list.of(ctx, 'add').filter((m) => m.dmg === t && m.global)
    const addMin = added.reduce((a, m) => a + m.value, 0)
    const addMax = added.reduce((a, m) => a + (m.max ?? m.value), 0)
    baseMin[t] = ((weapon?.min[t] ?? 0) + addMin) * skill.baseMultiplier
    baseMax[t] = ((weapon?.max[t] ?? 0) + addMax) * skill.baseMultiplier
    out[`${cap(t)}MinBase`] = baseMin[t]
    out[`${cap(t)}MaxBase`] = baseMax[t]
  }

  // 2. Conversion and gain-as.
  const conv = emptyConversion()
  for (const [from, to, pct] of skill.conversion) conv[from][to] += pct / 100
  const table = normaliseConversion(conv)
  const gain: GainTable = { physical: {}, lightning: {}, cold: {}, fire: {}, chaos: {} }
  for (const m of list.of(ctx, 'gain')) {
    for (const from of m.from ? [m.from] : DAMAGE_TYPES) gain[from][m.to!] = (gain[from][m.to!] ?? 0) + m.value / 100
  }
  const sumMin = summedBase(table, gain, baseMin)
  const sumMax = summedBase(table, gain, baseMax)
  for (const t of DAMAGE_TYPES) {
    out[`${cap(t)}SummedMinBase`] = sumMin[t]
    out[`${cap(t)}SummedMaxBase`] = sumMax[t]
  }

  // Speed first (step 6 in PoB's order): Ancestral Call's uptime below depends on it, and nothing in it on damage.
  // As PoB: 1 / (baseTime / round((1 + inc) × more, 2)).
  const rate = (weapon?.attackRate ?? 1 / skill.castTime) * (1 + skill.attackSpeedMultiplier / 100)
  const speedInc = 1 + list.sum(ctx, 'inc', 'speed') / 100
  // PoB: the skill's attack speed multiplier applies to the added time too.
  const baseTime = 1 / rate + (skill.additionalAttackTime ?? 0) / (1 + skill.attackSpeedMultiplier / 100)
  out.Speed = 1 / (baseTime / round2(speedInc * list.more(ctx, 'speed')) + (skill.extraAttackTime ?? 0))
  // A cooldown caps the rate: PoB's Speed = min(speed, 1 / Cooldown).
  if (skill.cooldown && skill.cooldown > 0) {
    out.Cooldown = skillCooldown(skill.cooldown, list.sum(ctx, 'inc', 'cooldownRecovery'), skill.cooldownUses ?? 1)
    out.Speed = Math.min(out.Speed, 1 / out.Cooldown)
  }
  // A crossbow fires its clip, then reloads (PoB CalcOffence: `Speed` is bolts over firing time plus reload time).
  // Attack speed speeds the reload too.
  if (skill.crossbow && weapon?.reloadTime) {
    const reloadRate = (1 + (list.sum(ctx, 'inc', 'speed') + list.sum(ctx, 'inc', 'reloadSpeed')) / 100) * list.more(ctx, 'speed') * list.more(ctx, 'reloadSpeed')
    const keep = list.sum(ctx, 'base', 'noConsume') / 100
    if (keep < 1) {
      const bolts = Math.max(1, skill.crossbow.bolts + list.sum(ctx, 'base', 'bolts')) / (1 - keep)
      const reload = (weapon.reloadTime / reloadRate) * (1 - Math.min(1, list.sum(ctx, 'base', 'instantReload') / 100))
      out.Speed = bolts / (bolts / out.Speed + reload)
    }
  }

  // Ancestral Call, as PoB2's calcAncestralBoost: one strike per interval is boosted (100% more, the multiplier PoB
  // passes for it), so the average effect is 1 + min(attack time / interval, 1). PoB folds it into `allMult`, which
  // scales every type before resistance and armour.
  const interval = skill.ancestralCallInterval
  out.AncestralCallDamageEffect = interval && interval > 0 ? 1 + Math.min(1 / out.Speed / interval, 1) : 1

  // 3 + 4. Increased and more by the final type, then the enemy's resistance minus penetration.
  let hit = 0
  // Physical before mitigation, and the enemy's flat reduction: armour is rolled again on the crit pass's bigger hit.
  let physRaw = 0
  // Fully Broken Armour: 25% increased damage taken from hits, scaled by "effect of Fully Broken Armour". It is
  // physical only, unless a flag widens it; all increased-taken sources sum, as in PoB's single INC pool.
  const brokenEffect = input.enemy.fullyBroken ? 25 * (1 + list.sum(ctx, 'inc', 'fullyBrokenEffect') / 100) : 0
  const flags = new Set(list.of(ctx, 'flag').map((m) => m.flag))
  const brokenTypes = new Set<DamageType>(
    flags.has('FullyBrokenArmourIncreasesAllDamageFromHits')
      ? DAMAGE_TYPES
      : ['physical', ...(flags.has('ArmourBreakColdDamageTaken') ? ['cold' as const] : []), ...(flags.has('ArmourBreakFireDamageTaken') ? ['fire' as const] : []), ...(flags.has('ArmourBreakLightningDamageTaken') ? ['lightning' as const] : [])],
  )
  const takenOf = (t: DamageType): number => 1 + ((input.enemy.takenInc ?? 0) + (brokenTypes.has(t) ? brokenEffect : 0)) / 100
  const armour = input.enemy.armour ?? 0
  const flatReduction = input.enemy.physicalReduction ?? 0
  for (const t of DAMAGE_TYPES) {
    const inc = 1 + list.sum(ctx, 'inc', 'damage', t) / 100
    const more = list.more(ctx, 'damage', t)
    const raw = ((sumMin[t] + sumMax[t] * list.more(ctx, 'maxDamage', t)) / 2) * inc * more * out.AncestralCallDamageEffect
    let factor: number
    if (t === 'physical') {
      // PoB sizes the armour roll on this type's average hit after increased and more (the non-crit pass here).
      physRaw = raw
      factor = 1 - enemyPhysicalReduction(armour, raw, flatReduction) / 100
    } else {
      const pen = list.of(ctx, 'pen').filter((m) => m.dmg === t).reduce((a, m) => a + m.value, 0)
      factor = 1 - (input.enemy.resist[t] - pen) / 100
    }
    const avg = raw * factor * takenOf(t)
    out[`${cap(t)}HitAverage`] = avg
    hit += avg
  }
  out.AverageHit = hit
  out.HitChance = skill.isAttack && input.accuracy !== undefined && !skill.alwaysHits && !flags.has('CannotBeEvaded') ? hitChance(input.enemy.evasion ?? 0, input.accuracy) : 100

  // 5. Crit chance and bonus.
  const baseCrit = (weapon?.critChance ?? 0) + list.sum(ctx, 'base', 'critChance')
  const critInc = list.sum(ctx, 'inc', 'critChance')
  // Critical Weakness (PoE2 1.0) adds flat total crit chance after increased and more, before the cap.
  const weakness = Math.min(10, Math.max(0, input.enemy.criticalWeaknessStacks ?? 0))
  out.CritChance = Math.min(100, baseCrit * (1 + critInc / 100) * list.more(ctx, 'critChance') + weakness)
  // A crit makes a second accuracy check; failing it leaves a normal hit (CalcOffence.lua:4160-4164).
  out.CritChance *= out.HitChance / 100
  // Never deal critical hits: no crit, whatever raised the chance, and nothing to re-roll (CalcOffence.lua:4082).
  if (flags.has('NeverCrit')) out.CritChance = 0
  let critBonusMore = list.more(ctx, 'critBonus')
  // Inevitable Critical Hits (keystone Forced Outcome; PoB CalcOffence.lua:4072-4101): a non-crit re-rolls until it
  // crits, each re-roll costing 50% of the crit bonus (data.inevitableCritDamageBonusPerReroll, Data/Misc.lua:521)
  // until none is left. PoB folds the expected bonus into a rounded "less" CritMultiplier and then counts every hit
  // as a crit.
  if (flags.has('InevitableCriticalHits') && out.CritChance > 0) {
    const chance = out.CritChance / 100
    let expected = 0
    for (let rerolls = 0; rerolls < 100; rerolls++) {
      const b = 1 + (INEVITABLE_CRIT_BONUS_PER_REROLL / 100) * rerolls
      if (b <= 0) break
      expected += b * (1 - chance) ** rerolls * chance
    }
    // PoB's round(x, 0) = floor(x + 0.5) (Modules/Common.lua:732).
    const less = Math.floor((1 - expected) * -100 + 0.5)
    critBonusMore *= 1 + less / 100
    out.InevitableCritLess = less
    out.CritChance = 100
  }
  const bonus = 100 * (1 + list.sum(ctx, 'inc', 'critBonus') / 100) * critBonusMore
  out.CritMultiplier = 1 + Math.max(0, bonus) / 100
  const c = out.CritChance / 100
  // PoB's crit pass multiplies the hit before mitigation, so armour takes a smaller share of a crit's physical part.
  const physCrit = physRaw * out.CritMultiplier * (1 - enemyPhysicalReduction(armour, physRaw * out.CritMultiplier, flatReduction) / 100) * takenOf('physical')
  const critHit = (hit - out.PhysicalHitAverage!) * out.CritMultiplier + physCrit
  out.AverageDamage = hit * (1 - c) + critHit * c

  // 7. DPS. A channelled hit lands on release, so it waits for the channel too (CalcOffence.lua:3406-3416).
  const hitSpeed = skill.minHitTime ? Math.min(out.Speed, 1 / skill.minHitTime) : out.Speed
  // An Aftershock repeats the hit. As PoB, it multiplies the DPS and leaves the hit's own figures alone.
  out.AftershockEffect = skill.noAftershock ? 1 : 1 + list.sum(ctx, 'base', 'aftershockChance') / 100
  out.TotalDPS = out.AverageDamage * hitSpeed * (out.HitChance / 100) * out.AftershockEffect
  return out
}
