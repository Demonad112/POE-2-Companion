/** F1: the saved check is its own record, and an import is told from the one before by its code. */
import { describe, expect, it } from 'vitest'
import { fixVerdict } from '@/components/character/FixCheck'
import { importIdOf } from '@/lib/fixChecks'

describe('fix check', () => {
  it('tells one code from the next, and offers nothing without either mark', () => {
    expect(importIdOf('abc', null)).toBe(importIdOf('abc', null))
    expect(importIdOf('abc', null)).not.toBe(importIdOf('abd', null))
    expect(importIdOf(null, '2026-12-01')).toBe('2026-12-01')
    expect(importIdOf(null, null)).toBe('')
  })

  it('never calls a missing reading closed', () => {
    expect(fixVerdict({ status: 'unknown', short: null })).toEqual({ label: 'Unknown: not read', tone: 'muted' })
    expect(fixVerdict({ status: 'closed', short: 0 }).tone).toBe('good')
  })
})
