/**
 * HG1-9 / HG1-2: the tree-version check, then keystone trust from the tree.
 *
 * The check compares the character's allocated node ids (as poe.ninja reports
 * them) with the shipped tree data. Any allocated id the data lacks means the
 * data predates the character's tree, so the tree's word on keystones is not
 * trusted. Only when the check passes may an unconfirmed keystone be applied
 * from the tree; a contradicted one never is.
 */

import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { analyzeCharacter } from '../src/analyze.js'
import { mainPayload } from './helpers/main-build.js'
import { keystoneEffectsOf } from '../src/keystones/index.js'
import { checkTreeVersion, PassiveTree, resolveAllocation, type PassiveTreeData } from '../src/tree/index.js'

const load = (p: string) => JSON.parse(readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8')) as unknown
const tree = new PassiveTree(load('../../data/generated/passive-tree.json') as PassiveTreeData)

const empty = { live: [], main: [], set1: [], set2: [] }

describe('checkTreeVersion', () => {
  it('is current when every allocated id is in the data', () => {
    const someId = [...tree.allNodes()][0]!.id
    const check = checkTreeVersion(tree, resolveAllocation(tree, { ...empty, live: [someId], main: [someId] }))
    expect(check).toEqual({ status: 'current', treeName: tree.treeName, missing: [] })
  })

  it('is stale and lists the ids the data lacks', () => {
    const check = checkTreeVersion(tree, resolveAllocation(tree, { ...empty, live: [999_999_001], set1: [999_999_002] }))
    expect(check.status).toBe('stale')
    expect(check.missing).toEqual([999_999_001, 999_999_002])
  })

  it('is current when the declared version matches, ignoring the data\'s pinned commit', () => {
    const someId = [...tree.allNodes()][0]!.id
    const declared = tree.treeName.split('@')[0]
    const check = checkTreeVersion(tree, resolveAllocation(tree, { ...empty, live: [someId], main: [someId] }), declared)
    expect(check).toEqual({ status: 'current', treeName: tree.treeName, missing: [] })
  })

  it('is stale on a newer declared tree even when every allocated id is in the data', () => {
    // A new tree can reuse node ids with new stats: coverage alone would call this current.
    const someId = [...tree.allNodes()][0]!.id
    const check = checkTreeVersion(tree, resolveAllocation(tree, { ...empty, live: [someId], main: [someId] }), 'PassiveTree-1.0')
    expect(check).toEqual({ status: 'stale', treeName: tree.treeName, missing: [], declared: 'PassiveTree-1.0' })
  })

  it('stays an id-coverage check when no version is declared', () => {
    const someId = [...tree.allNodes()][0]!.id
    expect(checkTreeVersion(tree, resolveAllocation(tree, { ...empty, live: [someId] }), null).status).toBe('current')
  })

  it('does not trust keystones from the tree for a character on a newer tree', async () => {
    const p = mainPayload()
    const a = await analyzeCharacter({ ...p, charModel: { ...p.charModel, passiveTreeName: 'PassiveTree-1.0' } }, { tree })
    expect(a.treeCheck.status).toBe('stale')
    expect(a.treeCheck.declared).toBe('PassiveTree-1.0')
    expect(a.keystones.fromTree).toEqual([])
    expect(a.warnings.join(' ')).toMatch(/passive tree \(PassiveTree-1\.0\) is not the version this tree data covers/)
  })

  it('reads the main build as current: PoB\'s tree carries every node it allocates (DATA-1)', async () => {
    const a = await analyzeCharacter(mainPayload(), { tree })
    expect(a.treeCheck).toEqual({ status: 'current', treeName: tree.treeName, missing: [] })
  })

  it('is unchecked without tree data', async () => {
    const a = await analyzeCharacter(mainPayload())
    expect(a.treeCheck).toEqual({ status: 'unchecked', treeName: null, missing: [] })
  })
})

describe('keystone trust from a current tree (HG1-2)', () => {
  const ci = [{ name: 'Chaos Inoculation' }]

  it('applies an unconfirmed keystone from a current tree and labels it', () => {
    const e = keystoneEffectsOf(ci, undefined, { treeCurrent: true })
    expect(e.chaosImmune).toBe(true)
    expect(e.applied).toEqual(['Chaos Inoculation'])
    expect(e.fromTree).toEqual(['Chaos Inoculation'])
    expect(e.unverified).toEqual([])
  })

  it('keeps it unconfirmed when the tree is not known to be current', () => {
    const e = keystoneEffectsOf(ci, undefined)
    expect(e.chaosImmune).toBe(false)
    expect(e.unverified.map((u) => u.kind)).toEqual(['unconfirmed'])
  })

  it('never applies a keystone the stats contradict', () => {
    const e = keystoneEffectsOf(ci, { life: 1823 } as never, { treeCurrent: true })
    expect(e.chaosImmune).toBe(false)
    expect(e.unverified.map((u) => u.kind)).toEqual(['contradicted'])
  })
})
