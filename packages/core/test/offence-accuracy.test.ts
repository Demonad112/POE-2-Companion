/**
 * The mini-calc against PoB on the 1.0 reference codes, with the 1.0 game data (packages/data/generated).
 * Oracles: test/reference/<name>/groups.oracle.json, written by headless PoB2 at vendor/pob2/PIN.json (npm run pob2:oracle).
 *
 * Acceptance bar (unchanged from Batch 3.1): the main skill within 25% of the code's TotalDPS, calibrated. No 1.0
 * reference code meets it today; each one is a known gap below with its PoB reason, and its error is the recorded
 * baseline. Per skill, the uncalibrated estimate's error against PoB's group row is recorded too, so a regression or
 * an improvement shows in the diff. Never widen a baseline without saying why in the PR.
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
    skillTypes: ps.actives,
    supports: ps.supports,
    treeNodes: gen('passive-tree').nodes,
    defaultResist: { physical: 0, lightning: 50, cold: 50, fire: 50, chaos: 0 },
  }
}

const NOT_ATTACK = 'Not estimated: only attack skills are estimated'

/**
 * Main skill per 1.0 reference code: the recorded error (null: no estimate) and why it misses the 25% bar.
 * `reason` is core's own reason when it makes no estimate.
 */
const MAIN_GAPS: Record<string, { errorPct: number | null; reason: string | undefined; why: string }> = {
  'pob2-1-0': { errorPct: null, reason: NOT_ATTACK, why: 'Shrapnel Trap: trap skills are not attacks in core; skill-levels.json has no level row for it' },
  // PoB2 0.27.0 flags trap skills' stat sets `attack` (exported from the game data), so skill-levels.json carries Fire
  // Trap and core now estimates it, far under PoB: core applies no trap damage modifiers.
  'poe2db-shadow-fire-trap-22': { errorPct: -96, reason: undefined, why: 'Fire Trap: core applies no trap damage modifiers (estimated since PoB2 0.27.0 flags it an attack)' },
  // The main active skill (3) is Dark Consequences, granted by Despair rather than socketed: core lists no input for it.
  'poe2db-lich-despair-96': { errorPct: null, reason: undefined, why: "the main skill is Despair's granted Dark Consequences, a spell" },
  'poe2db-lich-essence-drain-96': { errorPct: null, reason: NOT_ATTACK, why: 'Essence Drain is a spell DoT (PoB TotalDPS 0, TotalDotDPS 993,454)' },
  'poe2db-oracle-detonate-dead-90': { errorPct: null, reason: NOT_ATTACK, why: 'Detonate Dead is a spell' },
  'poe2db-smith-of-kitava-shield-wall-99': {
    errorPct: -96,
    reason: undefined,
    why:
      "Shield Wall's hit comes from the shield as off-hand weapon plus added physical per 15 shield armour " +
      '(PoB Data/Skills/act_str.lua:17398-17403 stats); core reads the main-hand weapon only. Also, the code allocates ' +
      'Resolute Technique (node 44017, never deal critical hits; PoB CritChance 0) and core still rolls 5% crit',
  },
}

/** Uncalibrated estimate vs PoB's group row, in percent rounded to a whole number, for every skill core estimates. */
const SKILL_BASELINE: Record<string, Record<string, number>> = {
  // PoB2 0.27.0 flags more 1.0 skills `attack` (traps, Blade of Night, Ethereal Knives, Shroud, Viper Strike), so core
  // now estimates them. Recorded as first baselines, not tuned: traps miss most (core has no trap damage modifiers).
  // PoB2 0.28.0: Concussive Trap -83 to -85, since PoB's row rose 12.5% with patch 1.0.1's skill data.
  'pob2-1-0': { 'Blade of Night': 44, 'Concussive Trap': -85, 'Ethereal Knives': 86, 'Freezing Trap': -89, Shroud: -17, 'Viper Strike': 33 },
  'poe2db-shadow-fire-trap-22': {
    'Blade of Night': 34,
    'Concussive Trap': -91,
    'Ethereal Knives': 50,
    'Fire Trap': -96,
    'Freezing Trap': -94,
    Shroud: -2,
    'Viper Strike': 9,
  },
  'poe2db-lich-despair-96': {},
  'poe2db-lich-essence-drain-96': {},
  'poe2db-oracle-detonate-dead-90': {},
  // Unconfirmed causes (no PoB mechanic isolated yet): Pounce is a wolf minion's attack, core prices it as the player's;
  // Leap Slam and Shield Charge differ in speed (core 2.44/s vs PoB 1.34/s and 3.05/s) and miss Resolute Technique.
  // Moved at PoB2 0.27.0 with the re-captured group rows and the re-saved code (quest rewards left the Config tab):
  // Pounce 21 to 10, Leap Slam -25 to -35.
  'poe2db-smith-of-kitava-shield-wall-99': { Pounce: 10, 'Leap Slam': -35, 'Shield Charge': -76, 'Shield Wall': -96 },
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
      got[s.name] = Math.round((calcPass(s.input).TotalDPS! / truth! - 1) * 100)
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
  const enemyOf = (snap: Awaited<ReturnType<typeof readPobSnapshotFromCode>>) => buildSkillInputs(snap, data()).find((s) => s.input)!.input!.enemy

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
    const enemy = buildSkillInputs(bare, rest).find((s) => s.input)!.input!.enemy
    expect(enemy.resist).toEqual({ physical: 0, lightning: 50, cold: 50, fire: 50, chaos: 0 })
    expect(enemy.armour ?? 0).toBe(0)
  })
})

