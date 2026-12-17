/** Web audit C3/C4: one disabled-checks list from capabilities, the tree check and the engine gate. */
import { describe, expect, it } from 'vitest'
import { capabilitiesFor } from '../src/capabilities.js'
import { disabledChecks, engineMismatchText, engineTreeText, treeMismatchText } from '../src/disabledChecks.js'
import { lineOrder } from '../src/provenance/line.js'

const DATA_TREE = 'PassiveTree-1.0@3d6df1a'
const current = { status: 'current', treeName: DATA_TREE, missing: [] } as const
const olderTree = { status: 'stale', treeName: DATA_TREE, missing: [], declared: 'PassiveTree-0.5' } as const

describe('lineOrder', () => {
  it('orders tree names and versions by league line', () => {
    expect(lineOrder('PassiveTree-0.5', DATA_TREE)).toBe(-1)
    expect(lineOrder('PassiveTree-1.1', DATA_TREE)).toBe(1)
    expect(lineOrder('1_0', '1.0.0')).toBe(0)
    expect(lineOrder(undefined, DATA_TREE)).toBeNull()
  })
})

describe('treeMismatchText (C4)', () => {
  it('calls an older tree older, never newer', () => {
    const t = treeMismatchText(olderTree)
    expect(t).toContain('older passive tree (PassiveTree-0.5)')
    expect(t).toContain('PassiveTree-1.0)')
    expect(t).not.toMatch(/newer/)
  })
  it('calls a newer tree newer', () => {
    expect(treeMismatchText({ ...olderTree, declared: 'PassiveTree-1.1' })).toContain('newer passive tree (PassiveTree-1.1)')
  })
  it('names no direction for an unordered tree or missing nodes alone', () => {
    expect(treeMismatchText({ ...olderTree, declared: 'Ruthless' })).toBe('This character uses Ruthless and the data here uses PassiveTree-1.0.')
    expect(treeMismatchText({ treeName: DATA_TREE, missing: [1, 2] })).toBe('2 of this character’s passive nodes are not in the data here (PassiveTree-1.0).')
    expect(treeMismatchText({ treeName: null, missing: [1] })).toContain('node is not in the data here (unknown)')
  })
})

describe('engine wording (C2)', () => {
  it('names both PoB2 versions on a mismatch', () => {
    const t = engineMismatchText('0.23.1', '0.26.0')
    expect(t).toContain('PoB2 0.23.1')
    expect(t).toContain('PoB2 0.26.0')
  })
  it('orders the code tree against the engine tree', () => {
    expect(engineTreeText('PassiveTree-0.5', 'PassiveTree-1.0')).toContain('an older passive tree')
    expect(engineTreeText('PassiveTree-1.1', 'PassiveTree-1.0')).toContain('a newer passive tree')
    expect(engineTreeText('Ruthless', 'PassiveTree-1.0')).toContain('another passive tree')
  })
})

describe('disabledChecks (C3)', () => {
  it('is empty when everything runs', () => {
    expect(disabledChecks({ capabilities: capabilitiesFor('1_0', '1.0.0', current), treeCheck: current, newerLine: null })).toEqual([])
  })

  it('lists the tree checks for an older tree, with the older-tree reason', () => {
    const [g, ...rest] = disabledChecks({ capabilities: capabilitiesFor('PassiveTree-0.5', '1.0.0', olderTree), treeCheck: olderTree, newerLine: null })
    expect(rest).toEqual([])
    expect(g).toMatchObject({ key: 'tree', checks: ['passive tree', 'keystones'] })
    expect(g!.reason).toContain('older passive tree')
  })

  it('lists every unconfirmed check for a newer line', () => {
    const stale = { ...olderTree, declared: 'PassiveTree-1.1' }
    const caps = capabilitiesFor('PassiveTree-1.1', '1.0.0', stale)
    const groups = disabledChecks({ capabilities: caps, treeCheck: stale, newerLine: { character: '1.1', data: '1.0' } })
    expect(groups.map((g) => g.key)).toEqual(['newer-line'])
    expect(groups[0]!.checks).toContain('resistances')
    expect(groups[0]!.reason).toContain('on 1.1 and the game data is 1.0')
    expect(disabledChecks({ capabilities: caps, treeCheck: stale, newerLine: null })[0]!.reason).toContain('newer league line')
  })

  it('adds the engine with its reason', () => {
    const a = { capabilities: capabilitiesFor('1_0', '1.0.0', current), treeCheck: current, newerLine: null }
    expect(disabledChecks(a, { kind: 'mismatch', engine: '0.23.1', data: '0.26.0' })).toEqual([
      { key: 'engine', checks: ['Path of Building engine'], reason: engineMismatchText('0.23.1', '0.26.0') },
    ])
    expect(disabledChecks(a, { kind: 'unsupported', declared: 'PassiveTree-0.5', shipped: 'PassiveTree-1.0' })[0]!.reason).toContain('older passive tree')
  })
})
