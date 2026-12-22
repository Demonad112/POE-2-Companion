/** C2: a data file that fails to load is named on the page, with one retry for everything that failed. */

import { describe, expect, it, vi } from 'vitest'
import { failedLabels, reportFailure, retryFailures, subscribeFailures } from '@/lib/dataFailures'

describe('dataFailures', () => {
  it('lists each failed file once, however many readers report it, and clears them one by one', () => {
    const a = reportFailure('passive tree', () => {})
    const b = reportFailure('passive tree', () => {})
    const c = reportFailure('monster data', () => {})
    expect(failedLabels()).toEqual(['passive tree', 'monster data'])
    a()
    expect(failedLabels()).toEqual(['passive tree', 'monster data'])
    b()
    c()
    expect(failedLabels()).toEqual([])
  })

  it('tells subscribers, and retries every failed reader', () => {
    const changed = vi.fn()
    const off = subscribeFailures(changed)
    const one = vi.fn()
    const two = vi.fn()
    const clear = [reportFailure('item data', one), reportFailure('item data', two)]
    expect(changed).toHaveBeenCalled()
    retryFailures()
    expect([one.mock.calls.length, two.mock.calls.length]).toEqual([1, 1])
    clear.forEach((f) => f())
    off()
  })

  it('returns the same list until it changes', () => {
    expect(failedLabels()).toBe(failedLabels())
  })
})
