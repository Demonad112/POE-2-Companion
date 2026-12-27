/**
 * The mini-calc against PoB on the 1.0 reference codes, with the 1.0 game data (packages/data/generated).
 * Oracles: test/reference/<name>/groups.oracle.json, written by headless PoB2 at vendor/pob2/PIN.json (npm run pob2:oracle).
 *
 * Acceptance bar (unchanged from Batch 3.1): the main skill within 25% of the code's TotalDPS, calibrated. The two trap
 * codes meet it (STATE item 16, phase 1); each other code is a known gap below with its PoB reason. Every error is the
 * recorded baseline. Per skill, the uncalibrated estimate's error against PoB's group row is recorded too, so a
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
  'pob2-1-0': { errorPct: -9, reason: undefined, why: 'Shrapnel Trap: within the bar' },
  'poe2db-shadow-fire-trap-22': { errorPct: -4, reason: undefined, why: 'Fire Trap: within the bar' },
  // The main active skill (3) is Dark Consequences, granted by the group's support Doedre's Undoing rather than
  // socketed (PoB Data/Skills/sup_int.lua ChaosFrogExplosionPlayer): core lists no input for it.
  'poe2db-lich-despair-96': { errorPct: null, reason: undefined, why: "the main skill is Doedre's Undoing's granted Dark Consequences, a triggered spell" },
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
  // Hit chance (STATE item 16, phase 1) took out an overestimate that hid other gaps. A likely one: with a dagger in each
  // hand PoB averages both, and core reads the main hand only (Viper Strike, Blade of Night, Ethereal Knives).
  // Shroud always hits. Frost Bomb's exposure raises it 18%; without that it would read -3 on the level 22 code, so the
  // exposure uncovered an overestimate elsewhere in that row, not yet traced.
  // A later group of the same skill is keyed with its number; PoB folds it into the first, so its row is the first's.
  'pob2-1-0': {
    'Blade of Night': -26,
    'Concussive Trap': -7,
    'Ethereal Knives': -4,
    'Freezing Trap': -15,
    'Shrapnel Trap': -9,
    'Shrapnel Trap (group 4)': -46,
    Shroud: -3,
    'Viper Strike': -31,
  },
  'poe2db-shadow-fire-trap-22': {
    'Blade of Night': -26,
    'Concussive Trap': -4,
    'Ethereal Knives': 7,
    'Fire Trap': -4,
    'Freezing Trap': -4,
    'Shrapnel Trap': -3,
    'Shrapnel Trap (group 5)': -37,
    Shroud: 14,
    'Viper Strike': -22,
  },
  'poe2db-lich-despair-96': {},
  'poe2db-lich-essence-drain-96': {},
  'poe2db-oracle-detonate-dead-90': {},
  // Pounce is used with weapon set 2: its talisman, level and speed now match PoB, and Infernal Cry's added fire and
  // the "against Burning Enemies" and "within 2 metres" lines are missing. It read 10 with set 1's mace, by chance.
  // Unconfirmed: Leap Slam and Shield Charge differ in speed (core 2.44/s vs PoB 1.34/s and 3.05/s) and miss
  // Resolute Technique.
  // Moved at PoB2 0.27.0 with the re-captured group rows and the re-saved code (quest rewards left the Config tab):
  // Leap Slam -25 to -35.
  'poe2db-smith-of-kitava-shield-wall-99': { Pounce: -68, 'Leap Slam': -35, 'Shield Charge': -76, 'Shield Wall': -96 },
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

