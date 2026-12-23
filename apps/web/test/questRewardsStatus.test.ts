/**
 * Batch 3: what a character slot says about its own code. The Reference slot renders the same results under its own
 * `PobEngineCode`, so an unclear reference code gives its reason there and nothing about the main character's.
 */
import { createElement, useContext } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { CharacterStatus } from '@/components/character/CharacterStatus'
import { PobEngineCode } from '@/lib/usePobEngine'

vi.mock('@/lib/usePobEngine', async () => {
  const { createContext } = await import('react')
  const Code = createContext<string | null>(null)
  return {
    PobEngineCode: Code,
    ENGINE_ON: true,
    startPobEngine: () => {},
    usePobEngineStatus: () =>
      useContext(Code) === 'reference'
        ? { status: 'unclear' }
        : { status: 'ready', where: 'browser', result: {}, questRewards: { uncounted: ['Interlude 2: Qimah'] } },
  }
})

const analysis = {
  source: 'pob-export',
  capabilities: { newerLine: false, notYet: [] },
  treeCheck: { status: 'ok', treeName: 'PassiveTree-1.0', declared: null, missing: [] },
  newerLine: null,
  reconciliation: null,
  engine: { pobVersion: '0.27.0', agreement: null, skillsAdded: 1, splitsAdded: 0, loadError: null },
} as never

const slot = (code: string) =>
  renderToStaticMarkup(createElement(PobEngineCode.Provider, { value: code }, createElement(CharacterStatus, { analysis })))

describe('quest rewards status by character slot', () => {
  it('gives the reason on an unclear reference code, with no engine figures', () => {
    const html = slot('reference')
    expect(html).toContain('quest rewards are counted')
    expect(html).not.toContain('data-testid="engine-status"')
  })

  it('says rewards were added on the other slot, naming what could not be', () => {
    const html = slot('main')
    expect(html).toContain('quest rewards added back. Not counted: Interlude 2: Qimah.')
    expect(html).not.toContain('quest rewards are counted')
  })
})

describe('engine notice (UI batch)', () => {
  it('keeps the engine line in view and folds the notes under it', () => {
    const html = slot('main')
    expect(html).toContain('<details data-testid="character-notes">')
    expect(html.indexOf('data-testid="engine-status"')).toBeGreaterThan(html.indexOf('</summary>'))
  })
})
