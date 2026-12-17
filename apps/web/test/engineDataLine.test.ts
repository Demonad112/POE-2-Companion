/** Web audit C2: the engine/data line under the character banner, from the lock's tag and version.json. */
import { describe, expect, it } from 'vitest'
import lock from '../pob-calc.lock.json'
import dataVersion from '../../../packages/data/generated/version.json'
import { DATA_POB_VERSION, DATA_TREE_VERSION, ENGINE_POB_VERSION, engineDataLine, versionOfTag } from '@/lib/pobEngineBrowser'

describe('versionOfTag', () => {
  it('reads the PoB2 version from either release tag form', () => {
    expect(versionOfTag('pob-calc-v0.26.0-1')).toBe('0.26.0')
    expect(versionOfTag('v0.23.1-1')).toBe('0.23.1')
    expect(versionOfTag('nightly')).toBeNull()
    expect(versionOfTag(undefined)).toBeNull()
  })
})

describe('engineDataLine', () => {
  it('names the engine, the data and the tree, then on or off', () => {
    expect(engineDataLine({ engine: '0.23.1', data: '0.26.0', tree: '1.0', on: false })).toBe('Calc engine PoB2 0.23.1 · Data PoB2 0.26.0 / tree 1.0 · off')
    expect(engineDataLine({ engine: '0.26.0', data: '0.26.0', tree: '1.0', on: true })).toMatch(/· on$/)
  })

  it('takes its defaults from the lock and version.json', () => {
    expect(ENGINE_POB_VERSION).toBe(versionOfTag((lock as { tag?: string }).tag) ?? lock.pinCommit.slice(0, 7))
    expect(DATA_POB_VERSION).toBe(dataVersion.pobVersion)
    expect(DATA_TREE_VERSION).toBe(dataVersion.treeVersion.replace(/_/g, '.'))
    expect(engineDataLine({ on: true })).toBe(`Calc engine PoB2 ${ENGINE_POB_VERSION} · Data PoB2 ${DATA_POB_VERSION} / tree ${DATA_TREE_VERSION} · on`)
  })
})
