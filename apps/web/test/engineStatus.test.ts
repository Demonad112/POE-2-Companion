/** #239: what the page says when the browser calculator fails. The message says what is shown, never the raw error. */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { EngineStatus } from '@/components/character/tabs/EngineStatus'
import { CharacterSlotContext, type CharacterSlot } from '@/lib/characterSlot'

const RAW = 'Failed to fetch dynamically imported module: https://example.invalid/pob-calc/x.mjs'
const status = vi.hoisted(() => ({ current: {} as object }))
vi.mock('@/lib/usePobEngine', () => ({ startPobEngine: () => {}, usePobEngineStatus: () => status.current }))

const render = (engine: object | null, slot: CharacterSlot = 'personal') =>
  renderToStaticMarkup(
    createElement(
      CharacterSlotContext.Provider,
      { value: slot },
      createElement(EngineStatus, { analysis: { source: 'pob-export', engine } as never }),
    ),
  )

describe('calculator failure messages', () => {
  it('says the calculator could not load, what is shown and what to do', () => {
    status.current = { status: 'error', message: RAW, where: 'browser' }
    const html = render(null)
    expect(html).toContain('The full calculator couldn’t load.')
    expect(html).toContain('The figures shown come from your code and this site’s own estimates.')
    expect(html).toContain('Reload the page to try again.')
    expect(html).not.toMatch(/https?:|Failed to fetch|Only the main skill/)
    expect(render(null, 'reference')).not.toMatch(/your/i)
  })

  it('keeps the raw error out when the calculator rejects the code', () => {
    status.current = { status: 'ready', where: 'browser', result: {} }
    const html = render({ pobVersion: null, agreement: null, skillsAdded: 0, splitsAdded: 0, loadError: RAW })
    expect(html).toContain('The full calculator couldn’t read your code.')
    expect(html).toContain('this site’s own estimates')
    expect(html).not.toMatch(/https?:|Failed to fetch/)
  })
})
