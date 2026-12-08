/**
 * The browser engine is pinned to one PoB2 release and its tree. A code built on a newer tree is not calculated:
 * the engine would read its node ids against the wrong tree and its numbers would be shown as authoritative.
 */
import { describe, expect, it } from 'vitest'
import { SHIPPED_TREE, unsupportedTree } from '@/lib/usePobEngine'

const withTree = (passiveTreeName?: unknown) => ({ type: 'pob', charModel: { passiveTreeName } })

describe('unsupportedTree', () => {
  it('reads the shipped tree from the data version', () => {
    expect(SHIPPED_TREE).toMatch(/^PassiveTree-\d+(\.\d+)*$/)
  })

  it('is null for a character on the shipped tree', () => {
    expect(unsupportedTree(withTree(SHIPPED_TREE))).toBeNull()
  })

  it('names a newer declared tree', () => {
    expect(unsupportedTree(withTree('PassiveTree-1.0'), 'PassiveTree-0.5')).toBe('PassiveTree-1.0')
  })

  it('leaves characters with no declared tree to the engine', () => {
    expect(unsupportedTree(withTree(undefined))).toBeNull()
    expect(unsupportedTree(withTree(42))).toBeNull()
    expect(unsupportedTree(null)).toBeNull()
    expect(unsupportedTree({})).toBeNull()
  })
})
