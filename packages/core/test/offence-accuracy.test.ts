/**
 * The mini-calc against PoB on the 1.0 reference codes, with the 1.0 game data (packages/data/generated).
 * Oracles: test/reference/<name>/groups.oracle.json, written by headless PoB2 at vendor/pob2/PIN.json (npm run pob2:oracle).
 *
 * Acceptance bar (unchanged from Batch 3.1): the main skill within 25% of the code's TotalDPS, calibrated. The two trap
 * codes and Shield Wall meet it (#220, phases 1 and 2); each other code is a known gap below with its PoB
 * reason. Every error is the recorded baseline. Per skill, the uncalibrated estimate's error against PoB's group row is recorded too, so a
 * regression or an improvement shows in the diff. Never widen a baseline without saying why in the PR.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { readPobSnapshotFromCode } from '../src/pob/export.js'
import { estimateOffence } from '../src/offence/index.js'
import { buildSkillInputs } from '../src/offence/input.js'
import { calcPass } from '../src/offence/pass.js'
import type { OffenceData } from '../src/offence/input.js'

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const gen = (f: string) => JSON.parse(readFileSync(here(`../../data/generated/${f}.json`), 'utf8'))

function data(): OffenceData {
  const ps = gen('pob-skills')
  return {
    bases: gen('bases').bases,
    skillLevels: gen('skill-levels').actives,
    exposure: gen('skill-levels').exposure,
    skillTypes: ps.actives,
    supports: ps.supports,
    treeNodes: gen('passive-tree').nodes,
    defaultResist: { physical: 0, lightning: 50, cold: 50, fire: 50, chaos: 0 },
  }
}

const NOT_ATTACK = 'Not estimated: only attack skills are estimated'

/**
 * Main skill per 1.0 reference code: the recorded error (null: no estimate) and, past the 25% bar, why it misses.
 * `reason` is core's own reason when it makes no estimate.
 */
const MAIN_GAPS: Record<string, { errorPct: number | null; reason: string | undefined; why: string }> = {
  'pob2-1-0': { errorPct: 0, reason: undefined, why: 'Shrapnel Trap: within the bar' },
  'poe2db-shadow-fire-trap-22': { errorPct: -0, reason: undefined, why: 'Fire Trap: within the bar' },
  // The main active skill (3) is Dark Consequences, granted by the group's support Doedre's Undoing rather than
  // socketed (PoB Data/Skills/sup_int.lua ChaosFrogExplosionPlayer): core lists no input for it.
  'poe2db-lich-despair-96': { errorPct: null, reason: undefined, why: "the main skill is Doedre's Undoing's granted Dark Consequences, a triggered spell" },
  'poe2db-lich-essence-drain-96': { errorPct: null, reason: NOT_ATTACK, why: 'Essence Drain is a spell DoT (PoB TotalDPS 0, TotalDotDPS 993,454)' },
  'poe2db-oracle-detonate-dead-90': { errorPct: null, reason: NOT_ATTACK, why: 'Detonate Dead is a spell' },
  'poe2db-smith-of-kitava-shield-wall-99': { errorPct: -9, reason: undefined, why: 'Shield Wall: within the bar' },
}

/** Uncalibrated estimate vs PoB's group row, in percent rounded to a whole number, for every skill core estimates. */
const SKILL_BASELINE: Record<string, Record<string, number>> = {
  // With a dagger in each hand PoB runs both (#210): Viper Strike hits with both, the others alternate, and
  // Blade of Night and Viper Strike have stats of their own for it. Every dagger skill is within 6%.
  // Shroud always hits. Frost Bomb's exposure raises it 18%; without that it would read -3 on the level 22 code, so the
  // exposure uncovered an overestimate elsewhere in that row, not yet traced.
  // A later group of the same skill is keyed with its number; PoB folds it into the first, so its row is the first's.
  'pob2-1-0': {
    'Blade of Night': 2,
    'Concussive Trap': -2,
    'Ethereal Knives': 1,
    'Freezing Trap': -7,
    'Shrapnel Trap': 0,
    'Shrapnel Trap (group 4)': -43,
    Shroud: 2,
    'Viper Strike': 2,
  },
  'poe2db-shadow-fire-trap-22': {
    'Blade of Night': -2,
    'Concussive Trap': -0,
    'Ethereal Knives': -3,
    'Fire Trap': -0,
    'Freezing Trap': -0,
    'Shrapnel Trap': -0,
    'Shrapnel Trap (group 5)': -38,
    Shroud: 1,
    'Viper Strike': -1,
  },
  'poe2db-lich-despair-96': {},
  'poe2db-lich-essence-drain-96': {},
  'poe2db-oracle-detonate-dead-90': {},
  // Phase 2 took Shield Wall from -96 to -14 and Shield Charge from -76 to -11: the shield is the weapon, and Shield
  // Charge hits once per 1.3 s channel. Still missing: Infernal Cry's added fire, "Every Rage also grants 1% increased
  // Fire Damage".
  // The lines phase 2 reads (attack damage per 75 shield armour, burning enemies, within 2 metres, no crits) also moved
  // Pounce from -68 to -60 and Leap Slam from -35 to 8. Leap Slam's 8 was two errors cancelling: core missed the 0.65 s
  // the gem adds to the swing (PoB additionalAttackTime). With it, the row read -44: the damage still missing above.
  // Mageblood's effect per duplicate Legacy is read since #224.
  // Aftershock chance is read since #266: 10% for Pounce (-60 before), 15% for Leap Slam's weapon set (-41 before).
  'poe2db-smith-of-kitava-shield-wall-99': { Pounce: -56, 'Leap Slam': -32, 'Shield Charge': -11, 'Shield Wall': -9 },
}

const REFS = Object.keys(MAIN_GAPS)
const load = (name: string) => readFileSync(here(`./reference/${name}/code.txt`), 'utf8').trim()
const oracleRows = (name: string) =>
  JSON.parse(readFileSync(here(`./reference/${name}/groups.oracle.json`), 'utf8')).rows as { group: number; skill: string; TotalDPS?: number }[]

describe.each(REFS)('mini-calc accuracy (1.0): %s', (name) => {
  const gap = MAIN_GAPS[name]!

  it('main skill: within 25% of TotalDPS, or the recorded known gap', async () => {
    const snap = await readPobSnapshotFromCode(load(name))
    const report = estimateOffence(snap, data())
    if (gap.errorPct === null) {
      expect(report.mainEstimate, gap.why).toBeNull()
      const main = buildSkillInputs(snap, data()).find((s) => s.group === snap.build.mainSocketGroup)
      expect(main?.reason, gap.why).toBe(gap.reason)
      return
    }
    expect(Math.round(report.errorPct!), gap.why).toBe(gap.errorPct)
    if (Math.abs(gap.errorPct) <= 25) {
      // Within the bar, so the calibrated estimates are shown.
      expect(report.state).toBe('calibrated')
      return
    }
    // Over the bar, so the estimates are not shown.
    expect(Math.abs(report.errorPct!)).toBeGreaterThan(25)
    expect(report.state).toBe('hidden')
  })

  it('per skill: the uncalibrated estimate against PoB\'s group row matches the recorded baseline', async () => {
    const snap = await readPobSnapshotFromCode(load(name))
    const rows = oracleRows(name)
    const got: Record<string, number> = {}
    for (const s of buildSkillInputs(snap, data())) {
      if (!s.input) continue
      const truth = rows.find((r) => r.group === s.group && r.skill === s.name)?.TotalDPS
      expect(truth, `${s.name} (group ${s.group}) has a PoB row`).toBeGreaterThan(0)
      got[s.name in got ? `${s.name} (group ${s.group})` : s.name] = Math.round((calcPass(s.input).TotalDPS! / truth! - 1) * 100)
    }
    expect(got).toEqual(SKILL_BASELINE[name])
  })

  it('under own/none config lists only the main skill and the Full DPS rows, with no estimate (criterion 4)', async () => {
    const snap = await readPobSnapshotFromCode(load(name))
    const report = estimateOffence(snap, data(), { exactOnly: true })
    const fullDps = new Map(snap.fullDpsSkills.map((r) => [r.stat.replace(/^\d+x /, ''), r.value]))
    expect(report.state).toBe('exact')
    for (const s of report.skills) {
      expect(s.label, s.name).toBeNull()
      if (s.group === report.mainGroup) expect(s.value).toBe(snap.playerStats.TotalDPS)
      else expect(s.value, s.name).toBe(fullDps.get(s.name))
    }
  })
})

describe('the enemy the code was calculated against', () => {
  const code = readFileSync(here('./reference/pob2-own/code.txt'), 'utf8').trim()
  const withInputs = (snap: Awaited<ReturnType<typeof readPobSnapshotFromCode>>, inputs: Record<string, number | boolean>) => {
    const set = snap.config.sets[0]!
    return { ...snap, config: { activeConfigSet: set.id, sets: [{ ...set, inputs: { ...set.inputs, ...inputs } }] } }
  }
  // pob2-own is a 0.5 code: its ids the 1.0 data lacks are stubbed, so the tree check (C2) doesn't stop the estimate.
  const covered = (snap: Awaited<ReturnType<typeof readPobSnapshotFromCode>>, d: OffenceData = data()): OffenceData => {
    for (const spec of snap.tree.specs) for (const id of spec.nodes) d.treeNodes[String(id)] ??= {} as OffenceData['treeNodes'][string]
    return d
  }
  const enemyOf = (snap: Awaited<ReturnType<typeof readPobSnapshotFromCode>>) => buildSkillInputs(snap, covered(snap)).find((s) => s.input)!.input!.enemy

  it('reads armour and resistances from the code: its placeholders when the fields were left empty', async () => {
    const enemy = enemyOf(await readPobSnapshotFromCode(code))
    expect(enemy.armour).toBe(8063)
    expect(enemy.resist).toEqual({ physical: 0, lightning: 50, cold: 50, fire: 50, chaos: 0 })
  })

  it('prefers what the player typed over the placeholder, and a broken armour is zero', async () => {
    const snap = withInputs(await readPobSnapshotFromCode(code), { enemyFireResist: 75, enemyArmour: 1000, enemyPhysicalReduction: 15 })
    const enemy = enemyOf(snap)
    expect(enemy.resist.fire).toBe(75)
    expect(enemy.resist.cold).toBe(50)
    expect(enemy.armour).toBe(1000)
    expect(enemy.physicalReduction).toBe(15)
    expect(enemyOf(withInputs(snap, { conditionEnemyArmourBroken: true })).armour).toBe(0)
  })

  it('falls back to the game defaults when the code says nothing (no data.defaultResist needed)', async () => {
    const snap = await readPobSnapshotFromCode(code)
    const bare = { ...snap, config: { activeConfigSet: null, sets: [] } }
    const { defaultResist: _omit, ...rest } = data()
    const enemy = buildSkillInputs(bare, covered(snap, rest)).find((s) => s.input)!.input!.enemy
    expect(enemy.resist).toEqual({ physical: 0, lightning: 50, cold: 50, fire: 50, chaos: 0 })
    expect(enemy.armour ?? 0).toBe(0)
  })
})

