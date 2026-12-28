/** CL14: the Basic / Pro switch keeps its name (tests and the Menu use it) and says which one is on. */
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { ProToggle } from '@/components/shared/ProToggle'
import { PersistedStateProvider } from '@/hooks/usePersistedState'

describe('ProToggle', () => {
  it('describes the current choice to screen readers', () => {
    const html = renderToStaticMarkup(
      <PersistedStateProvider>
        <ProToggle />
      </PersistedStateProvider>,
    )
    const id = /aria-describedby="([^"]+)"/.exec(html)?.[1]
    expect(id).toBeTruthy()
    expect(html).toMatch(new RegExp(`id="${id}"[^>]*>Basic detail is on<`))
  })
})
