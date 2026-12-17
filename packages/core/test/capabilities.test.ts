/** F7: capability flags. A 1.0 character on 0.5 data is "not yet" for everything unconfirmed. */
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { analyzeCharacter } from '../src/analyze.js'
import { capabilitiesFor, ONE_ZERO_CONFIRMED } from '../src/capabilities.js'
import { pobToCharModel } from '../src/pob/to-model.js'
import { PassiveTree, type PassiveTreeData } from '../src/tree/index.js'

const current = { status: 'current' } as const
const stale = { status: 'stale' } as never

describe('capabilitiesFor', () => {
  it('marks everything unconfirmed as not working for a 1.0 character on 0.5 data', () => {
    const c = capabilitiesFor('PassiveTree-1.0', '0.5.5', stale)
    expect(c.newerLine).toBe(true)
    expect(c.works).toEqual([])
    expect(c.notYet).toContain('resistances')
    expect(c.items.every((i) => i.basis === 'unconfirmed')).toBe(true)
  })

  it('trusts only confirmed checks on a newer line', () => {
    const c = capabilitiesFor('PassiveTree-1.0', '0.5.5', stale, new Set(['resistances', 'life']))
    expect(c.works).toEqual(['resistances', 'life'])
    expect(c.items.find((i) => i.id === 'life')?.basis).toBe('verified-1.0')
    expect(c.notYet).toContain('damage numbers')
  })

  it('works on the same line, tree checks needing a current tree', () => {
    expect(capabilitiesFor('0_5', '0.5.5', current).notYet).toEqual([])
    expect(capabilitiesFor('0_5', '0.5.5', stale).notYet).toEqual(['passive tree', 'keystones'])
  })

  it('gates nothing when a version is unknown', () => {
    expect(capabilitiesFor(undefined, '0.5.5', current).newerLine).toBe(false)
  })

  it('keeps ONE_ZERO_CONFIRMED empty: the data is 1.0 now, so it gates only codes on a newer line, which none confirms', () => {
    expect(existsSync(new URL('./reference/pob2-1-0/code.txt', import.meta.url))).toBe(true)
    expect(ONE_ZERO_CONFIRMED.size).toBe(0)
  })
})

describe('the 1.0 reference code on the shipped 1.0 data (pob-1-0 Batch 2)', () => {
  const json = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'))
  const tree = new PassiveTree(json('../../data/generated/passive-tree.json') as PassiveTreeData)
  const dataVersion = json('../../data/generated/version.json')
  const code = readFileSync(new URL('./reference/pob2-1-0/code.txt', import.meta.url), 'utf8').trim()

  it('is on the same line as the data, so every check works and ONE_ZERO_CONFIRMED does not apply', async () => {
    const a = await analyzeCharacter(await pobToCharModel(code), { source: 'pob-export', tree, dataVersion })
    expect(a.capabilities.newerLine).toBe(false)
    expect(a.capabilities.notYet).toEqual([])
    expect(a.capabilities.items.every((i) => i.basis === 'current-data')).toBe(true)
  })
})
