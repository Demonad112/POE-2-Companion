/** C14: "rubric", "EHP" and "max … hit" link to where About the data explains them. */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { termLinks } from '@/components/character/termLinks'

const html = (s: string) => renderToStaticMarkup(<>{termLinks(s)}</>)

describe('term links on the grade cards', () => {
  it('links each term to its section and keeps the rest of the text', () => {
    expect(html('84% of the rubric')).toMatch(/84% of the <a [^>]*href="\/methodology#grade"[^>]*>rubric<\/a>/)
    expect(html('EHP')).toMatch(/href="\/methodology#ehp"[^>]*>EHP<\/a>/)
    expect(html('3,808 max chaos hit')).toMatch(/^3,808 <a [^>]*href="\/methodology#largest-hit"[^>]*>max chaos hit<\/a>$/)
  })

  it('leaves text with no term alone', () => {
    expect(termLinks('7 of 9 items graded')).toBe('7 of 9 items graded')
  })
})
