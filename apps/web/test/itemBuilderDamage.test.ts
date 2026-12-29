/** #245: why the item builder has no damage figure. It never shows the raw error, which can hold a URL. */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { DAMAGE_FAILED, Damage } from '@/components/character/ItemBuilder'

const RAW = 'Failed to fetch dynamically imported module: https://example.invalid/pob-calc/x.mjs'
vi.mock('@/lib/usePobEngine', async (original) => ({
  ...(await original<object>()),
  usePobEngineStatus: () => ({ status: 'error', message: RAW, where: 'browser' }),
}))

describe('item builder damage', () => {
  it('says the calculator could not load and what to do, without the raw error', () => {
    const html = renderToStaticMarkup(createElement(Damage, { pobCode: 'code', slotName: 'Helmet', itemText: 'x', planKey: 'k' }))
    expect(html).toContain('Damage is unknown: the full calculator couldn’t load. Reload the page to try again.')
    expect(html).not.toMatch(/https?:|Failed to fetch/)
  })

  it('has one fixed sentence for each way a run can fail', () => {
    for (const text of Object.values(DAMAGE_FAILED)) expect(text).toMatch(/^Damage is unknown: the full calculator /)
  })
})
