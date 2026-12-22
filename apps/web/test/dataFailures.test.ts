/** C2: a data file that fails to load is named on the page, with one retry for everything that failed. */

import { describe, expect, it, vi } from 'vitest'
import { dataFailures } from '@/lib/dataFailures'

describe('dataFailures', () => {
  it('lists each failed file once, however many readers report it, and clears them one by one', () => {
    const a = dataFailures.report('passive tree', () => {})
    const b = dataFailures.report('passive tree', () => {})
    const c = dataFailures.report('monster data', () => {})
    expect(dataFailures.get()).toEqual(['passive tree', 'monster data'])
    a()
    expect(dataFailures.get()).toEqual(['passive tree', 'monster data'])
    b()
    c()
    expect(dataFailures.get()).toEqual([])
  })

  it('tells subscribers, and retries every failed reader', () => {
    const changed = vi.fn()
    const off = dataFailures.subscribe(changed)
    const one = vi.fn()
    const two = vi.fn()
    const clear = [dataFailures.report('item data', one), dataFailures.report('item data', two)]
    expect(changed).toHaveBeenCalled()
    dataFailures.retry()
    expect([one.mock.calls.length, two.mock.calls.length]).toEqual([1, 1])
    clear.forEach((f) => f())
    off()
  })

  it('returns the same list until it changes', () => {
    expect(dataFailures.get()).toBe(dataFailures.get())
  })
})
