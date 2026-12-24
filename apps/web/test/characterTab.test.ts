import { describe, expect, it } from 'vitest'
import { TAB_IDS, hashId, slotForHash, tabForHash, targetForHash, withHash } from '@/lib/characterTab'

describe('character tab hash', () => {
  it('opens Overview with no hash or an unknown one', () => {
    expect(tabForHash('')).toBe('overview')
    expect(tabForHash('#nope')).toBe('overview')
  })
  it('maps every tab id to itself', () => {
    for (const id of TAB_IDS) expect(tabForHash(`#${id}`)).toBe(id)
  })
  it('keeps the old deep links working', () => {
    expect(tabForHash('#findings')).toBe('overview')
    expect(tabForHash('#headroom')).toBe('defences')
    expect(tabForHash('#damage-review')).toBe('damage')
    expect(tabForHash('#progress-history')).toBe('progress')
    expect(tabForHash('#advanced-fold')).toBe('advanced')
    for (const id of ['detail-checks', 'checks-list', 'character-notes', 'passive-tree', 'reconciliation', 'attribution'])
      expect(tabForHash(`#${id}`)).toBe('advanced')
  })
  it('opens the Compare tab from its own hash and from the old #compare', () => {
    for (const hash of ['#slot=compare', '#compare']) {
      expect(slotForHash(hash)).toBe('compare')
      // It names a slot, not an element, and leaves your own character's tab on its default.
      expect(targetForHash(hash)).toBeNull()
      expect(tabForHash(hash)).toBe('overview')
    }
    expect(slotForHash('#progress')).toBeNull()
  })
  it('scrolls to an alias but not to a tab id', () => {
    expect(targetForHash('#headroom')).toBe('headroom')
    expect(targetForHash('#gear')).toBeNull()
    expect(targetForHash('')).toBeNull()
  })
  it('survives a malformed escape', () => {
    expect(hashId('#%E0%A4%A')).toBe('%E0%A4%A')
  })
})

describe('withHash', () => {
  const first = { hash: '', opened: new Set(['overview'] as const) }
  it('keeps the same state for the same hash, so React skips the render', () => {
    expect(withHash(first, '')).toBe(first)
  })
  it('opens the tab an alias belongs to and remembers it', () => {
    const next = withHash(first, '#headroom')
    expect([...next.opened]).toEqual(['overview', 'defences'])
    expect(withHash(next, '#defences').opened).toBe(next.opened)
  })
})
