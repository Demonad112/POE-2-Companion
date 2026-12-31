/**
 * The three PoB 0.28.0 bugs that 0.28.1 fixes, held as PoB's own rows on the reference builds. A pin that brings one
 * back fails here instead of being accepted as a new baseline.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

interface Row {
  skill?: string
  TotalDPS?: number
  Cooldown?: number
  Speed?: number
}
const rows = (path: string, skill: string) =>
  (JSON.parse(readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8')).rows as Row[]).filter((r) => r.skill === skill)

describe('PoB 0.28.1 on the reference builds', () => {
  it('Charged Staff adds its damage to quarterstaff attacks again (act_int.lua asks for ModFlag.Quarterstaff)', () => {
    const [main] = rows('../../pob-calc/fixtures/oracle/ninja-default.groups.oracle.json', 'Storm Wave')
    expect(Math.round(main!.TotalDPS!)).toBe(141_203)
  })

  it('Thunderstorm DPS is no longer 1000 times too low (SkillStatMap.lua has div = 1000)', () => {
    const [storm] = rows('./reference/poe2db-oracle-detonate-dead-90/groups.oracle.json', 'Thunderstorm')
    expect(storm!.TotalDPS!).toBeGreaterThan(6000)
  })

  it('Fortifying Cry has figures again (a shield skill is not checked against the main hand)', () => {
    const [cry] = rows('./reference/poe2db-smith-of-kitava-shield-wall-99/groups.oracle.json', 'Fortifying Cry')
    expect(cry!.Cooldown).toBeGreaterThan(0)
    expect(cry!.Speed).toBeGreaterThan(0)
  })
})
