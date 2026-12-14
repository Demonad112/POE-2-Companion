/**
 * A1: the Damage tab's per-skill list names each skill once. A skill set up in two socket groups (pob2-own runs Hollow
 * Focus in groups 3 and 16, Hollow Resonance in 4 and 17) is one row that lists both groups.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { readPobSnapshotFromCode } from '../src/pob/export.js'
import { estimateOffence, mergeSameSkill, type CheckedSkill } from '../src/offence/index.js'
import type { OffenceData } from '../src/offence/input.js'

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const gen = (f: string) => JSON.parse(readFileSync(here(`../../data/generated/${f}`), 'utf8'))

function data(): OffenceData {
  const ps = gen('pob-skills.json')
  return {
    bases: gen('bases.json').bases,
    skillLevels: gen('skill-levels.json').actives,
    skillTypes: ps.actives,
    supports: ps.supports,
    treeNodes: gen('passive-tree.json').nodes,
  }
}

const row = (group: number, name: string, value: number | null, label: string | null = null): CheckedSkill => ({ group, name, value, label, reason: null, unread: [], mix: null })

describe('mergeSameSkill', () => {
  it('keeps one row per name, in first-seen order, listing every group', () => {
    const out = mergeSameSkill([row(1, 'A', 10), row(2, 'B', 5, '≈ est.'), row(3, 'B', 7, '≈ est.'), row(4, 'C', null)], 1)
    expect(out.map((k) => [k.name, k.group, k.groups])).toEqual([
      ['A', 1, undefined],
      ['B', 3, [3, 2]],
      ['C', 4, undefined],
    ])
  })

  it('prefers the main group, then a code number, then an estimate, then nothing', () => {
    expect(mergeSameSkill([row(2, 'A', 999, '≈ est.'), row(5, 'A', 1)], 5)[0]!.group).toBe(5)
    expect(mergeSameSkill([row(2, 'A', 999, '≈ est.'), row(3, 'A', 1)], 9)[0]!.group).toBe(3)
    expect(mergeSameSkill([row(2, 'A', null), row(3, 'A', 1, '≈ est.')], 9)[0]!.group).toBe(3)
  })

  it('does not add the figures together', () => {
    expect(mergeSameSkill([row(2, 'A', 100), row(3, 'A', 40)], 9)[0]!.value).toBe(100)
  })
})

describe.each([false, true])('pob2-own lists each skill once (exactOnly %s)', (exactOnly) => {
  it('Hollow Resonance and Hollow Focus appear once, each standing for both groups', async () => {
    const snap = await readPobSnapshotFromCode(readFileSync(here('./reference/pob2-own/code.txt'), 'utf8').trim())
    const report = estimateOffence(snap, data(), { exactOnly })
    const names = report.skills.map((s) => s.name)
    expect(new Set(names).size).toBe(names.length)
    const hr = report.skills.find((s) => s.name === 'Hollow Resonance')!
    // Under exactOnly group 17 has no Full DPS row, so it is not listed at all.
    expect(hr.groups).toEqual(exactOnly ? undefined : [4, 17])
    // The code's Full DPS row for the skill sits on group 4.
    expect(hr.value).toBeCloseTo(257307.7170699, 3)
    if (!exactOnly) expect(report.skills.find((s) => s.name === 'Hollow Focus')!.groups?.sort((a, b) => a - b)).toEqual([3, 16])
  })
})
