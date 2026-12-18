/**
 * finish-1-0 PR 6: the two PoE2 1.0 mechanics core calculates itself.
 *
 * Guard: PoB2 PlayerStat `sharedGuardAbsorb` (Modules/BuildDisplayStats.lua:195), spent before every other pool
 * (Modules/CalcDefence.lua:515-581). The Oracle Detonate Dead 1.0 code carries 304 Guard; its PoB oracle
 * (test/reference/poe2db-oracle-detonate-dead-90) reproduces it.
 *
 * Inevitable Critical Hits: Oracle notable Forced Outcome (node 55135), PoB ModParser.lua:3521 flag and
 * CalcOffence.lua:4072-4101. The "less" values below are PoB's own loop run in LuaJIT at the pin
 * (data.inevitableCritDamageBonusPerReroll = -50, Data/Misc.lua:521; round = floor(x + 0.5), Common.lua:732).
 * End to end, PoB gives every Detonate Dead code skill CritChance 100 with the node allocated; core estimates none of
 * those skills (spells), so the pass is checked on a hand-built attack.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { analyzeCharacter } from '../src/analyze.js'
import { effectivePool } from '../src/keystones/index.js'
import { parseModLine } from '../src/offence/parse.js'
import { zeroTypes } from '../src/offence/conversion.js'
import { calcPass, INEVITABLE_CRIT_BONUS_PER_REROLL, type PassInput } from '../src/offence/pass.js'
import { pobToCharModel } from '../src/pob/to-model.js'

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const ddCode = readFileSync(here('./reference/poe2db-oracle-detonate-dead-90/code.txt'), 'utf8').trim()

describe('Guard (sharedGuardAbsorb)', () => {
  it('reads the code\'s Guard into defense and puts it first in the pool', async () => {
    const a = await analyzeCharacter(await pobToCharModel(ddCode), { source: 'pob-export' })
    const oracle = JSON.parse(readFileSync(here('./reference/poe2db-oracle-detonate-dead-90/oracle.json'), 'utf8')).export.PlayerStat
    expect(oracle.sharedGuardAbsorb).toBe(304)
    expect(a.defense.guard).toBe(304)
    const pool = effectivePool(a.defense, a.keystones)
    const without = effectivePool({ ...a.defense, guard: null }, a.keystones)
    expect(pool.parts[0]).toBe('Guard')
    expect(pool.total! - without.total!).toBe(304)
    expect(without.parts).not.toContain('Guard')
  })

  it('leaves a build without Guard as it was', async () => {
    const code = readFileSync(here('./reference/poe2db-smith-of-kitava-shield-wall-99/code.txt'), 'utf8').trim()
    const a = await analyzeCharacter(await pobToCharModel(code), { source: 'pob-export' })
    expect(a.defense.guard).toBeNull()
    expect(effectivePool(a.defense, a.keystones).parts).not.toContain('Guard')
  })
})

describe('Inevitable Critical Hits', () => {
  const none = zeroTypes()
  const input = (critChance: number, lines: string[] = []): PassInput => ({
    weapon: { type: 'Staff', min: { ...none, physical: 100 }, max: { ...none, physical: 100 }, critChance, attackRate: 1 },
    skill: { isAttack: true, isSpell: false, melee: true, area: false, projectile: false, baseMultiplier: 1, attackSpeedMultiplier: 0, castTime: 1, conversion: [] } as never,
    mods: lines.flatMap((l) => parseModLine(l) ?? []),
    conds: new Set(),
    enemy: { resist: { ...none } },
  })

  it('reads Forced Outcome\'s line as PoB\'s flag', () => {
    expect(parseModLine('Inevitable Critical Hits')).toEqual([expect.objectContaining({ kind: 'flag', flag: 'InevitableCriticalHits' })])
    expect(INEVITABLE_CRIT_BONUS_PER_REROLL).toBe(-50)
  })

  it.each([
    [5, -93],
    [12.5, -82],
    [30, -59],
    [50, -37],
    [80, -12],
  ])('at %s% crit chance: every hit crits with %i% less crit bonus (PoB)', (chance, less) => {
    const out = calcPass(input(chance, ['Inevitable Critical Hits']))
    expect(out.InevitableCritLess).toBe(less)
    expect(out.CritChance).toBe(100)
    // Base crit bonus 100%: the multiplier is 1 + 1 × (1 + less / 100).
    expect(out.CritMultiplier).toBeCloseTo(1 + (1 + less / 100), 10)
    expect(out.AverageDamage).toBeCloseTo(out.AverageHit! * out.CritMultiplier!, 6)
  })

  it('does nothing without crit chance or without the flag', () => {
    expect(calcPass(input(0, ['Inevitable Critical Hits'])).InevitableCritLess).toBeUndefined()
    expect(calcPass(input(10)).CritChance).toBe(10)
  })
})
