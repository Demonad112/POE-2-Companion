/** One DPS number for the Overview: the skill's hit DPS (PoB's TotalDPS), so the hero and the Sheet agree (Overview fix 6). */

import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { headlineDps, mainSkillDps, skillsFromPobCalc } from '../src/dps/index.js'
import { analyzeCharacter } from '../src/analyze.js'
import { pobToCharModel } from '../src/pob/to-model.js'
import { readPobSnapshotFromCode } from '../src/pob/export.js'
import { toSnapshot } from '../src/progress/index.js'
import { TARGET_STATS } from '../src/progress/targets.js'

describe('headlineDps', () => {
  it('is the hit DPS, not hit plus damage over time', () => {
    expect(headlineDps({ dps: 186706, dotDps: 1200, totalDps: 187906 })).toEqual({ value: 186706, includesDot: false })
  })
  it('falls back to the damage-over-time total, flagged, for a skill that only ticks', () => {
    expect(headlineDps({ dps: 0, dotDps: 900, totalDps: 900 })).toEqual({ value: 900, includesDot: true })
  })
  it('is null with no skill or no damage', () => {
    expect(headlineDps(null)).toBeNull()
    expect(headlineDps({ dps: 0, dotDps: 0, totalDps: 0 })).toBeNull()
  })
})

/**
 * A2: the Overview tile read 420.1k, "Why these grades" 420,111 and the Damage tab 420,815 (hit plus ignite). Every
 * "Main skill DPS" now reads `mainSkillDps`: the hit DPS, rounded, on pob2-own the code's TotalDPS.
 */
describe('mainSkillDps', () => {
  it('is headlineDps of the primary, rounded', () => {
    expect(mainSkillDps({ primary: { dps: 420111.4, dotDps: 703.4, totalDps: 420814.8 } as never })).toBe(420111)
    expect(mainSkillDps({ primary: null })).toBeNull()
  })

  it('is the figure the progress snapshot and the DPS target carry, on pob2-own', async () => {
    const code = readFileSync(fileURLToPath(new URL('./reference/pob2-own/code.txt', import.meta.url)), 'utf8').trim()
    const a = await analyzeCharacter(await pobToCharModel(code))
    const snap = await readPobSnapshotFromCode(code)
    expect(mainSkillDps(a.dps)).toBe(Math.round(snap.playerStats.TotalDPS!))
    expect(toSnapshot(a, '').dps).toBe(mainSkillDps(a.dps))
    expect(TARGET_STATS.find((t) => t.stat === 'dps')!.read(a)).toBe(mainSkillDps(a.dps))
  })
})

describe('skillsFromPobCalc', () => {
  it("is true once any skill carries PoB's engine figure", () => {
    expect(skillsFromPobCalc({ skills: [{ provenance: 'pob-export' }, { provenance: 'pob-calc' }] as never })).toBe(true)
  })

  it('is false for the code or poe.ninja alone, a split from PoB included', () => {
    expect(skillsFromPobCalc({ skills: [{ provenance: 'pob-export', splitProvenance: 'pob-calc' }] as never })).toBe(false)
    expect(skillsFromPobCalc(null)).toBe(false)
  })
})
