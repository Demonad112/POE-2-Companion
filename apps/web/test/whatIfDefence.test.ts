/** C15: What-if shows the defence score as the same percent as the rest of the page, not "0.46 / 0.50". */
import { describe, expect, it } from 'vitest'
import { defenceScore, fmtDefence } from '@/components/character/WhatIfPanel'

describe('What-if defence score', () => {
  it('reads 0.46 of the 0.50 defence part as 92%', () => {
    const a = { assessment: { defence: 0.46, defenceUnscoredReason: null }, defense: { maxHits: [], resistances: [] } } as never
    expect(fmtDefence(defenceScore(a))).toBe('92%')
    expect(fmtDefence(null)).toBe('—')
  })
})
