/** CL11: the banner and the header badge already name the patch, so the page header doesn't repeat it. */
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { PageHeader, checkedPatchLine } from '@/components/layout/PageHeader'
import { CURRENT_PATCH } from '@/lib/constants'

describe('PageHeader', () => {
  it('has no patch line of its own', () => {
    const html = renderToStaticMarkup(<PageHeader eyebrow="Endgame roadmap" title="Progression" accent="Checklist" description="x" />)
    expect(html).not.toContain(`Data ${CURRENT_PATCH}`)
    expect(html).not.toMatch(/· checked/)
  })

  it('names the checked patch only when it differs from the data patch', () => {
    expect(checkedPatchLine('1.0.1', '1.0.1')).toBeNull()
    expect(checkedPatchLine('1.0.2', '1.0.1')).toBe('Guide checked against 1.0.1')
  })

  it('can show a sentence-case eyebrow', () => {
    const html = renderToStaticMarkup(<PageHeader eyebrow="Endgame roadmap" eyebrowStyle="sentence" title="P" accent="C" description="x" />)
    expect(html).toContain('class="eyebrow">Endgame roadmap<')
  })
})
