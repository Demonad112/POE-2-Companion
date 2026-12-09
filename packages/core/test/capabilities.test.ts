/** F7: capability flags. A 1.0 character on 0.5 data is "not yet" for everything unconfirmed. */
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { capabilitiesFor, ONE_ZERO_CONFIRMED } from '../src/capabilities.js'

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

  it('keeps ONE_ZERO_CONFIRMED empty until a real 1.0 code is committed', () => {
    const haveCode = existsSync(new URL('./reference/pob2-1-0/code.txt', import.meta.url))
    if (!haveCode) expect(ONE_ZERO_CONFIRMED.size).toBe(0)
  })
})
