/**
 * The browser engine is pinned to one PoB2 release and its tree. A code built on a newer tree is not calculated:
 * the engine would read its node ids against the wrong tree and its numbers would be shown as authoritative.
 */
import { describe, expect, it } from 'vitest'
import { SHIPPED_TREE, unsupportedTree } from '@/lib/usePobEngine'
import { DATA_POB_COMMIT, ENGINE_POB_COMMIT, engineMatchesData } from '@/lib/pobEngineBrowser'
import lock from '../pob-calc.lock.json'
import dataVersion from '../../../packages/data/generated/version.json'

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

describe('engineMatchesData', () => {
  it('runs the engine only when its PoB2 commit is the data’s', () => {
    expect(engineMatchesData('3d6df1a6600976d50131baa5698e606f31e51db5', '3d6df1a6600976d50131baa5698e606f31e51db5')).toBe(true)
    expect(engineMatchesData('7d6f530cbdab20389ff8bc6ba97a37ac27f74e41', '3d6df1a6600976d50131baa5698e606f31e51db5')).toBe(false)
    expect(engineMatchesData('7d6f530cbdab20389ff8bc6ba97a37ac27f74e41', null)).toBe(false)
    expect(engineMatchesData('', '')).toBe(false)
  })

  it('reads both commits from the shipped lock and data version', () => {
    expect(ENGINE_POB_COMMIT).toBe(lock.pinCommit)
    expect(DATA_POB_COMMIT).toBe(dataVersion.pobCommit)
    expect(engineMatchesData()).toBe(lock.pinCommit === dataVersion.pobCommit)
  })
})
