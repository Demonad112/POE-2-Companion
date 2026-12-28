/** CL1: the primer's fact lists show only confirmed rows, like every other guide row (hide, don't label). */
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { FactList } from '@/components/checklist/MechanicsPrimer'
import { oneZeroChanges, primerFacts } from '@/data/mechanicsPrimer'
import { isShown } from '@/lib/visibleRows'
import { PersistedStateProvider } from '@/hooks/usePersistedState'

describe('MechanicsPrimer fact lists', () => {
  it('leave out every fact without a 1.0 source', () => {
    const facts = [...primerFacts, ...oneZeroChanges]
    const hidden = facts.filter((f) => !isShown(f))
    expect(hidden.map((f) => f.id)).toContain('primer-boss-death')
    const html = renderToStaticMarkup(
      <PersistedStateProvider>
        <FactList facts={facts} />
      </PersistedStateProvider>,
    )
    for (const f of hidden) expect(html, f.id).not.toContain(`id="${f.id}"`)
    for (const f of facts.filter(isShown)) expect(html, f.id).toContain(`id="${f.id}"`)
  })
})
