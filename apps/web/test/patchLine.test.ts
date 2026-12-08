/**
 * Content written for an older league line is labelled once a new line is live (0.5 rows under 1.0), but point
 * patches inside one line (0.5.4 rows under 0.5.5) are not: they rarely invalidate a guide and would only add noise.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { lineLabel, patchLine, predatesLine } from '@/lib/patch'
import { SourceFlag } from '@/components/shared/SourceFlag'
import type { SourceRef } from '@/lib/types'

describe('predatesLine', () => {
  it('flags an earlier league line', () => {
    expect(predatesLine('0.5.5', '1.0.0')).toBe(true)
    expect(predatesLine('0.4', '0.5.5')).toBe(true)
  })

  it('does not flag point patches or hotfix letters inside one line', () => {
    expect(predatesLine('0.5.4b', '0.5.5')).toBe(false)
    expect(predatesLine('0.5.5', '0.5.5')).toBe(false)
  })

  it('does not flag newer content or unparseable input', () => {
    expect(predatesLine('1.0', '0.5.5')).toBe(false)
    expect(predatesLine('unknown', '1.0')).toBe(false)
    expect(patchLine('league start')).toBeNull()
  })

  it('labels by line', () => {
    expect(lineLabel('0.5.4b')).toBe('0.5')
  })
})

describe('SourceFlag', () => {
  const row = (asOfPatch: string): SourceRef => ({ sourceDoc: 'strategy-guide', asOfPatch, verified: 'confirmed' }) as SourceRef

  it('shows nothing for confirmed content on the live line', () => {
    expect(renderToStaticMarkup(createElement(SourceFlag, { source: row('0.5.5'), livePatch: '0.5.5' }))).toBe('')
  })

  it('labels confirmed content from an earlier line', () => {
    const html = renderToStaticMarkup(createElement(SourceFlag, { source: row('0.5.5'), livePatch: '1.0.0' }))
    expect(html).toContain('Written for 0.5')
    expect(html).toContain('not yet re-checked for 1.0.0')
  })
})
