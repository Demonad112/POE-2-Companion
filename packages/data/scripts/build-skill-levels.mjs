/**
 * Per-level data of PoB2's attack skills, for the damage mini-calc (Batch 3).
 *
 * Output: generated/skill-levels.json
 *
 *   actives{}  skill name -> { castTime, flags (baseFlags), constants ([stat, value]), quality ([stat, value per 1%
 *              quality], the gem's qualityStats), levels: [[baseMultiplier, attackSpeedMultiplier, cooldown,
 *              storedUses, levelRequirement (the character level the gem level needs), additionalAttackTime? (seconds added to the
 *              attack time, only when the level has one)], ...] indexed by gem level - 1 (cooldown in seconds, 0: none), buffStats? }
 *   buffStats  { stats, levels: [[value per stat], ...] indexed by gem level - 1 }: a buff's per-level added damage per
 *              stack (Charged Staff: `charged_staff_attack_{minimum,maximum}_added_lightning_damage_per_stack`), which
 *              PoB adds to other attacks. Only flat values (statInterpolation 1) are kept; any other fails the build.
 *
 *   hit?       a trap's hit, when the gem's own effect is only the throw: { flags, constants, types (PoB skill types),
 *              levels: [[baseMultiplier], ...] }. PoB calculates a trap from this effect, which has no cooldown.
 *   ammo?      a crossbow ammunition skill's loading effect: { levels: [bolts per clip, ...] indexed by gem level - 1,
 *              reload (its `active_skill_reload_speed_+%_final`, 0 when none), quality ([stat, value per 1% quality]) }.
 *   doubleHits? true for a skill that strikes with both weapons at once when dual wielding
 *              (`display_skill_hits_with_both_weapons_when_dual_wielding`, PoB's doubleHitsWhenDualWielding).
 *   alwaysHits? true when the hit can't be evaded (the `global_always_hit` stat, PoB's cannotBeEvaded); also on `hit`.
 *   shield?    a skill that hits with the shield (`shieldAttack` flag) and has an attack time of its own: { per, of (the
 *              shield stats counted together), levels: [[minimum, maximum, added minimum per `per`, added maximum per
 *              `per`, attackTime (ms), critChance], ...] }, all physical. Triggered ones have no attack time and none.
 *   exposure{} skill name -> the Elemental Exposure it puts on the enemy (its constant magnitude).
 *
 * Only skills whose first stat set is flagged `attack` are kept: an attack's hit is the weapon's damage times
 * `baseMultiplier`, so the table is all the calc needs. Spells, whose base damage is a per-level table of its own,
 * are left out and the mini-calc reports them as "not estimated". Supports are read from pob-skills.json (their
 * constants carry the values).
 *
 * Read from PoB's loaded data (tools/pob2/export/skill-levels.lua) at the pinned revision (vendor/pob2/PIN.json).
 *
 * Usage: npm run build:skill-levels -w @poe2/data
 */

import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pobCommit, pobCommitDate, pobExport } from './lib/pob.mjs'
import { writeDataVersion } from './lib/version.mjs'

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'generated')

const PER_STACK = /_(minimum|maximum)_added_[a-z]+_damage_per_stack$/

/** The stat set's per-stack added-damage stats and their per-level values, or undefined when it has none. */
function buffStatsOf(name, set) {
  const idx = set.stats.flatMap((s, i) => (PER_STACK.test(s) ? [i] : []))
  if (!idx.length) return undefined
  const levels = set.statLevels.map((l) => {
    for (const i of idx) if (l.interpolation[i] !== 1) throw new Error(`${name} level ${l.level}: ${set.stats[i]} is not a flat value`)
    return idx.map((i) => l.values[i])
  })
  return { stats: idx.map((i) => set.stats[i]), levels }
}

/** Constant stats PoB maps to Fire, Cold and Lightning Exposure (Data/SkillStatMap.lua). */
const EXPOSURE_STATS = ['active_skill_all_elemental_exposure_magnitude', 'all_exposure_on_hit_magnitude']

const SHIELD_ADDED = /^off_hand_minimum_added_physical_damage_per_(\d+)_shield_(armour|armour_and_evasion_rating)$/

/** The shield as a `shieldAttack` skill's weapon, or undefined when the skill has no attack time (it is triggered). */
function shieldOf(name, a, set) {
  if (!set.baseFlags.includes('shieldAttack') || !a.levels.some((l) => l.attackTime)) return undefined
  const fail = (why) => {
    throw new Error(`${name}: ${why}`)
  }
  const minStat = set.stats.find((s) => SHIELD_ADDED.test(s)) ?? fail('no added physical damage per shield armour')
  const [, per, of] = SHIELD_ADDED.exec(minStat)
  const stats = ['off_hand_weapon_minimum_physical_damage', 'off_hand_weapon_maximum_physical_damage', minStat, minStat.replace('minimum', 'maximum')]
  const idx = stats.map((s) => (set.stats.includes(s) ? set.stats.indexOf(s) : fail(`no ${s}`)))
  const levels = a.levels.map((l) => {
    const row = set.statLevels.find((s) => s.level === l.level) ?? fail(`level ${l.level} has no stats`)
    for (const i of idx) if (row.interpolation[i] !== 1) fail(`level ${l.level}: ${set.stats[i]} is not a flat value`)
    if (!l.attackTime || l.critChance === undefined) fail(`level ${l.level} has no attack time or crit chance`)
    return [...idx.map((i) => row.values[i]), l.attackTime, l.critChance]
  })
  return { per: Number(per), of: of === 'armour' ? ['Armour'] : ['Armour', 'Evasion'], levels }
}

const BOLTS = 'base_number_of_crossbow_bolts'

/** A crossbow ammunition's bolts per clip by gem level, its own reload modifier and its quality stats. */
function ammoOf(name, a) {
  const set = a.statSet
  const constant = (stat) => set.constantStats.find(([s]) => s === stat)?.[1]
  const at = set.stats.indexOf(BOLTS)
  const levels = a.levels.map((l) => {
    const fixed = constant(BOLTS)
    if (at < 0 || fixed !== undefined) return fixed ?? 1
    const row = set.statLevels.find((s) => s.level === l.level)
    if (row?.interpolation[at] !== 1) throw new Error(`${name} level ${l.level}: no flat ${BOLTS}`)
    return row.values[at]
  })
  return { levels, reload: constant('active_skill_reload_speed_+%_final') ?? 0, quality: a.qualityStats ?? [] }
}

/** `{ alwaysHits: true }` for a stat set PoB reads as unevadable (SkillStatMap.lua `global_always_hit`). */
const alwaysHits = (set) => (set.stats.includes('global_always_hit') ? { alwaysHits: true } : {})

const exported = pobExport('skill-levels')
const actives = {}
for (const name of Object.keys(exported.actives).sort()) {
  const a = exported.actives[name]
  const set = a.statSet
  if (!set || !set.baseFlags.includes('attack')) continue
  actives[name] = {
    castTime: a.castTime ?? 1,
    flags: set.baseFlags,
    constants: set.constantStats,
    quality: a.qualityStats ?? [],
    // A sixth value only for gem levels that add to the attack time (PoB's `additionalAttackTime`, seconds).
    levels: a.levels.map((l) => [l.baseMultiplier ?? 1, l.attackSpeedMultiplier ?? 0, l.cooldown ?? 0, l.storedUses ?? 1, l.levelRequirement ?? 0, ...(l.additionalAttackTime ? [l.additionalAttackTime] : [])]),
    ...alwaysHits(set),
    ...(set.stats.includes('display_skill_hits_with_both_weapons_when_dual_wielding') ? { doubleHits: true } : {}),
  }
  const buffStats = buffStatsOf(name, set)
  if (buffStats) actives[name].buffStats = buffStats
  const ammo = exported.ammo[name]
  if (ammo?.statSet) actives[name].ammo = ammoOf(name, ammo)
  const shield = shieldOf(name, a, set)
  if (shield) actives[name].shield = shield
  const hit = exported.hits[name]
  if (hit?.statSet?.baseFlags.includes('attack')) {
    actives[name].hit = {
      flags: hit.statSet.baseFlags,
      constants: hit.statSet.constantStats,
      types: hit.skillTypes,
      levels: hit.levels.map((l) => [l.baseMultiplier ?? 1]),
      ...alwaysHits(hit.statSet),
    }
  }
}

const exposure = {}
for (const name of Object.keys(exported.actives).sort()) {
  const row = exported.actives[name].statSet?.constantStats.find(([stat]) => EXPOSURE_STATS.includes(stat))
  if (row) exposure[name] = row[1]
}

const out = {
  source: { repo: 'PathOfBuilding-PoE2', commit: pobCommit, license: 'MIT (Path of Building Community)', generatedAt: pobCommitDate },
  actives,
  exposure,
}
writeFileSync(join(outDir, 'skill-levels.json'), JSON.stringify(out))
writeDataVersion(outDir)
console.log(`skill-levels.json: ${Object.keys(actives).length} attack skills`)
