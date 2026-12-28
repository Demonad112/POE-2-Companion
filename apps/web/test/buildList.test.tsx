/** CHAR-23: each row of the builds list says what helps a player choose, with one main action. */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BuildList } from '@/components/character/BuildList'
import { ANALYZABLE_BUILDS } from '@/lib/catalogBuilds'

const html = renderToStaticMarkup(<BuildList builds={ANALYZABLE_BUILDS} busyId={null} onOpen={() => {}} />)
const rows = html.split('data-testid="build-row"').slice(1)
const text = (s: string) => s.slice(s.indexOf('>') + 1).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const row = (name: string) => rows.find((r) => r.includes(`Analyse ${name}`))!

describe('a row of the builds list', () => {
  it('shows the three grades, the main skill and the largest hit', () => {
    expect(rows).toHaveLength(5)
    for (const r of rows) expect(r.match(/class="grade-mark"/g)).toHaveLength(3)
    const wall = text(row('Shield Wall'))
    expect(wall).toContain('Defence Grade S Gear Grade A Damage Grade B')
    expect(wall).toContain('Main skill Shield Wall, 230,069 DPS')
    expect(wall).toContain('Largest hit survived 8,405 physical')
  })

  it('says why damage has no grade', () => {
    for (const name of ['Essence Drain', 'Despair']) expect(text(row(name))).toContain('Damage Grade —')
    expect(text(row('Essence Drain'))).toContain('Main skill Essence Drain, damage over time only. The damage grade counts hits.')
    expect(text(row('Despair'))).toContain('Main skill none with a damage figure in this code, so damage isn’t graded here.')
  })

  it('says a low-level build is graded on the endgame scale, and only that one', () => {
    expect(rows.filter((r) => r.includes('endgame scale'))).toEqual([row('Fire Trap')])
  })

  it('has one main action: Compare is the quieter button', () => {
    for (const r of rows) {
      const [analyse, compare] = r.match(/<button[^>]*>/g)!
      expect(analyse).toContain('btn-secondary')
      expect(compare).toContain('btn-ghost')
    }
  })

  it('puts no bracket beside a grade and never says "your"', () => {
    expect(text(html)).not.toMatch(/[()]|\byour?\b/i)
  })
})
