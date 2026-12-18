/**
 * Content written for an older league line is labelled once a new line is live (0.5 rows under 1.0), but point
 * patches inside one line (0.5.4 rows under 0.5.5) are not: they rarely invalidate a guide and would only add noise.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { lineLabel, patchLine, patchStory, predatesLine } from '@/lib/patch'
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
  const row = (asOfPatch: string, overrides: Partial<SourceRef> = {}): SourceRef =>
    ({ sourceDoc: 'strategy-guide', asOfPatch, verified: 'confirmed', ...overrides }) as SourceRef

  it('shows nothing for confirmed content on the live line', () => {
    expect(renderToStaticMarkup(createElement(SourceFlag, { source: row('0.5.5'), livePatch: '0.5.5' }))).toBe('')
  })

  it('labels confirmed content from an earlier line', () => {
    const html = renderToStaticMarkup(createElement(SourceFlag, { source: row('0.5.5'), livePatch: '1.0.0' }))
    expect(html).toContain('Written for 0.5')
    expect(html).toContain('not yet re-checked for 1.0.0')
  })

  describe('compact mode (B5)', () => {
    it('picks Conflicting sources (danger style) first, even when predatesLine is also true', () => {
      const html = renderToStaticMarkup(
        createElement(SourceFlag, {
          source: row('0.5.5', { verified: 'conflicting', note: 'Sources disagree on boss damage.' }),
          livePatch: '1.0.0',
          compact: true,
        }),
      )
      expect(html).toContain('data-testid="patch-status-pill"')
      expect(html).toContain('Conflicting sources')
      expect(html).toContain('bg-danger/20')
      expect(html).toContain('sr-only')
      expect(html).toContain('Sources disagree on boss damage.')
      expect(html).not.toContain('rounded')
    })

    it('picks Written for {line} second when predatesLine holds (over Unverified)', () => {
      const html = renderToStaticMarkup(
        createElement(SourceFlag, {
          source: row('0.5.5', { verified: 'unverified' }),
          livePatch: '1.0.0',
          compact: true,
        }),
      )
      expect(html).toContain('data-testid="patch-status-pill"')
      expect(html).toContain('Written for 0.5')
      expect(html).toContain('sr-only')
      expect(html).toContain('not yet re-checked for 1.0.0')
      expect(html).not.toContain('Unverified')
    })

    it('picks Unverified third when on the live line and unverified', () => {
      const html = renderToStaticMarkup(
        createElement(SourceFlag, {
          source: row('1.0.0', { verified: 'unverified', note: 'Needs live check.' }),
          livePatch: '1.0.0',
          compact: true,
        }),
      )
      expect(html).toContain('data-testid="patch-status-pill"')
      expect(html).toContain('Unverified')
      expect(html).toContain('Needs live check.')
    })

    it('falls back to Pending · patch {asOfPatch} when confirmed on the live line, keeping citation links', () => {
      const html = renderToStaticMarkup(
        createElement(SourceFlag, {
          source: row('1.0.0', {
            verified: 'confirmed',
            citations: ['dQw4w9WgXcQ@02:00'],
          }),
          livePatch: '1.0.0',
          compact: true,
        }),
      )
      expect(html).toContain('data-testid="patch-status-pill"')
      expect(html).toContain('Pending · patch 1.0.0')
      expect(html).toContain('sr-only')
      expect(html).toContain('▶ ')
    })
  })
})

describe('patchStory (A3)', () => {
  it('before 1.0: getting ready, on the live patch data', () => {
    expect(patchStory('0.5.5', '0.5.5')).toEqual({
      heroPatch: '0.5.5',
      lede: 'Your 0.5.5 endgame guide: what to do next and why, in a line or two.',
      statusHeading: 'Getting ready for 1.0',
      statusNote: 'This site runs on 0.5.5 data until 1.0 launches.',
    })
  })
  it('1.0 live, data still 0.5.5: the hero says 1.0 and the list says the data lags', () => {
    expect(patchStory('1.0.0', '0.5.5')).toEqual({
      heroPatch: '1.0.0',
      lede: 'Your 1.0.0 endgame guide, on 0.5.5 data for now: what to do next and why.',
      statusHeading: 'What works on 1.0 so far',
      statusNote: 'Game data is still from 0.5.5 until the 1.0 update lands.',
    })
  })
  it('live and data on one line: no note', () => {
    expect(patchStory('1.0.1', '1.0.0')).toEqual({
      heroPatch: '1.0.1',
      lede: 'Your 1.0.1 endgame guide: what to do next and why, in a line or two.',
      statusHeading: 'What works right now',
      statusNote: null,
    })
  })
})
