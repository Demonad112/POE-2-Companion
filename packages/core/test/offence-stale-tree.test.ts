/**
 * C2: the fallback estimate reads passives by node id, so a code whose tree is not the data's gets no estimate. Its own
 * figures stay. An undeclared tree is judged by node coverage alone, as `checkTreeVersion` does.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { readPobSnapshotFromCode } from '../src/pob/export.js'
import { estimateOffence } from '../src/offence/index.js'
import { STALE_TREE_REASON, type OffenceData } from '../src/offence/input.js'
import type { PobSnapshot } from '../src/pob/snapshot.js'

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const gen = (f: string) => JSON.parse(readFileSync(here(`../../data/generated/${f}`), 'utf8'))

function data(): OffenceData {
  const ps = gen('pob-skills.json')
  const tree = gen('passive-tree.json')
  return {
    bases: gen('bases.json').bases,
    skillLevels: gen('skill-levels.json').actives,
    skillTypes: ps.actives,
    supports: ps.supports,
    treeNodes: tree.nodes,
    treeName: tree.treeName,
  }
}

const read = (ref: string) => readPobSnapshotFromCode(readFileSync(here(`./reference/${ref}/code.txt`), 'utf8').trim())
const declaring = (snap: PobSnapshot, treeVersion: string | null): PobSnapshot => {
  const copy = structuredClone(snap)
  for (const spec of copy.tree.specs) spec.treeVersion = treeVersion as string
  return copy
}
const estimated = (snap: PobSnapshot) => estimateOffence(snap, data(), { showAnyway: true }).skills.filter((s) => s.label)

describe('estimateOffence and the passive tree check', () => {
  it('estimates a code on the data’s tree', async () => {
    expect(estimated(await read('poe2db-smith-of-kitava-shield-wall-99')).length).toBeGreaterThan(0)
  })

  it('withholds estimates when the code declares another tree, though every node id exists', async () => {
    const snap = declaring(await read('poe2db-smith-of-kitava-shield-wall-99'), '1_1')
    const report = estimateOffence(snap, data(), { showAnyway: true })
    expect(estimated(snap)).toEqual([])
    const main = report.skills.find((s) => s.group === report.mainGroup)!
    expect(main.value).toBe(snap.playerStats.TotalDPS)
    expect(main.mix).toBeNull()
    expect(report.skills.every((s) => s.unread.length === 0)).toBe(true)
    expect(report.skills.some((s) => s.reason === STALE_TREE_REASON)).toBe(true)
  })

  it('keeps the code’s Full DPS rows on a stale tree', async () => {
    const report = estimateOffence(await read('pob2-own'), data())
    expect(report.skills.find((s) => s.name === 'Staggering Palm')!.value).toBeCloseTo(182201, -1)
    expect(report.skills.filter((s) => s.label)).toEqual([])
  })

  it('judges an undeclared tree by node coverage alone', async () => {
    expect(estimated(declaring(await read('poe2db-smith-of-kitava-shield-wall-99'), null)).length).toBeGreaterThan(0)
    expect(estimated(declaring(await read('pob2-own'), null))).toEqual([])
  })
})
