/**
 * Patch-day switches read from build variables, so a new league or a "data may be outdated" banner takes a rebuild,
 * not a code change. Bad input falls back to the shipped defaults rather than breaking trade links.
 */
import { describe, expect, it } from 'vitest'
import { LEAGUES, TRADE_LEAGUE, parseFlag, parseLeagues } from '@/lib/constants'

describe('parseLeagues', () => {
  it('splits, trims and de-duplicates, keeping order (newest first)', () => {
    expect(parseLeagues(' New League , Old League,New League ')).toEqual(['New League', 'Old League'])
  })

  it('is null for unset, empty or comma-only input, so the default list applies', () => {
    expect(parseLeagues(undefined)).toBeNull()
    expect(parseLeagues('')).toBeNull()
    expect(parseLeagues(' , ,')).toBeNull()
  })
})

describe('parseFlag', () => {
  it('is on only for 1, true or yes', () => {
    for (const v of ['1', 'true', 'TRUE', ' yes ']) expect(parseFlag(v)).toBe(true)
    for (const v of [undefined, '', '0', 'false', 'on?']) expect(parseFlag(v)).toBe(false)
  })
})

describe('defaults without build variables', () => {
  it('trades in the newest league', () => {
    expect(LEAGUES.length).toBeGreaterThan(0)
    expect(TRADE_LEAGUE).toBe(LEAGUES[0])
  })
})
