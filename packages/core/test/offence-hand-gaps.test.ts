/**
 * STATE item 22: swing time, on the 1.0 reference codes, against PoB's `Speed` for the same group
 * (groups.oracle.json). Damage gaps in these rows are recorded in offence-accuracy.test.ts.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { readPobSnapshotFromCode } from '../src/pob/export.js'
import { buildSkillInputs, type OffenceData } from '../src/offence/input.js'
import { calcPass } from '../src/offence/pass.js'

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const gen = (f: string) => JSON.parse(readFileSync(here(`../../data/generated/${f}.json`), 'utf8'))
const skills = gen('pob-skills')
const data: OffenceData = {
  bases: gen('bases').bases,
  skillLevels: gen('skill-levels').actives,
  exposure: gen('skill-levels').exposure,
  skillTypes: skills.actives,
  supports: skills.supports,
  treeNodes: gen('passive-tree').nodes,
}

async function speeds(name: string, skill: string): Promise<{ core: number; pob: number }> {
  const snap = await readPobSnapshotFromCode(readFileSync(here(`./reference/${name}/code.txt`), 'utf8').trim())
  const rows = JSON.parse(readFileSync(here(`./reference/${name}/groups.oracle.json`), 'utf8')).rows as { group: number; skill: string; Speed: number }[]
  const found = buildSkillInputs(snap, data).find((s) => s.name === skill && s.input)!
  return { core: calcPass(found.input!).Speed!, pob: rows.find((r) => r.group === found.group && r.skill === skill)!.Speed }
}

describe('a gem level that adds to the attack time (PoB additionalAttackTime)', () => {
  // This build's attack speed reads about 5% low in core on every skill, so Leap Slam is held to the same ratio as
  // Shield Charge, which has no added time.
  it('Leap Slam is as close to PoB\'s rate as a skill without it', async () => {
    const leap = await speeds('poe2db-smith-of-kitava-shield-wall-99', 'Leap Slam')
    const charge = await speeds('poe2db-smith-of-kitava-shield-wall-99', 'Shield Charge')
    expect(leap.core / leap.pob).toBeCloseTo(charge.core / charge.pob, 2)
  })
})
