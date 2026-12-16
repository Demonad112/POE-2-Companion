import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { NO_KEYSTONE_EFFECTS, type BuildAssessment, type KeystoneEffects } from '@poe2/core'
import { BuildScore } from '@/components/BuildScore'
import { HoldingUp } from '@/components/character/HoldingUp'
import { PersistedStateProvider } from '@/hooks/usePersistedState'

// Only the fields BuildScore reads.
const assessment = {
  note: 'n',
  defence: 0.3,
  offence: null,
  offenceUnscoredReason: 'r',
  pool: { total: 1000, chaos: 1000, label: 'combined life', excluded: [] },
  strengths: [],
  weaknesses: [],
  caveats: [],
} as unknown as BuildAssessment

const render = (k: Partial<KeystoneEffects>) =>
  renderToStaticMarkup(createElement(PersistedStateProvider, null, createElement(BuildScore, { assessment, keystones: { ...NO_KEYSTONE_EFFECTS, ...k } })))

describe('keystones the sheet does not confirm (B1)', () => {
  it('does not say the stats contradict a keystone nothing could check', () => {
    const html = render({
      unverified: [{ keystone: 'Iron Reflexes', kind: 'unconfirmed', reason: 'evasion rating is not reported, so its effect cannot be confirmed' }],
    })
    expect(html).not.toContain('contradict')
    expect(html).toContain('Not confirmed')
    expect(html).toContain('Iron Reflexes')
  })

  it('keeps the contradicted list for keystones the stats rule out', () => {
    const html = render({
      unverified: [{ keystone: 'Chaos Inoculation', kind: 'contradicted', reason: 'maximum life reads 1,823' }],
    })
    expect(html).toContain('Contradicted by your stats')
    expect(html).not.toContain('Not confirmed')
  })

  it('labels a keystone counted from the tree alone', () => {
    const html = render({
      notes: [{ keystone: 'Mind Over Matter', text: 'All damage is taken from mana before life.' }],
      fromTree: ['Mind Over Matter'],
    })
    expect(html).toContain('from the tree')
  })
})

describe('"Why these grades" shows the working (B4)', () => {
  it('draws the defence score against the rubric and the cross-validated chip from core data', () => {
    const axis = { score: 0.84, grade: 'A', range: null, letter: 'A', missing: null, tips: [], sentence: '' } as never
    const a = { ...assessment, strengths: ['Elemental resistances capped.'], weaknesses: [{ severity: 'warning', text: 'Chaos resistance 53 of 75.' }] } as unknown as BuildAssessment
    const html = renderToStaticMarkup(
      createElement(PersistedStateProvider, null, createElement(BuildScore, { assessment: a, keystones: NO_KEYSTONE_EFFECTS, axis, crossValidated: true })),
    )
    expect(html).toContain('data-defence-score')
    expect(html).toContain('84%')
    expect(html).toContain('S from 85%, A from 70%, B from 55%, C from 40%')
    expect(html).toContain('Cross-validated')
    // Holding up / Gaps moved to their own callouts on the Overview (HoldingUp).
    expect(html).not.toContain('Elemental resistances capped.')
  })

  it('Holding up / Gaps: strengths and weaknesses as two callouts, critical first with a badge', () => {
    const a = {
      strengths: ['Elemental resistances capped.'],
      weaknesses: [
        { severity: 'warning', text: 'Chaos resistance 53 of 75.' },
        { severity: 'critical', text: 'Largest hit is small.' },
      ],
    } as unknown as BuildAssessment
    const html = renderToStaticMarkup(createElement(HoldingUp, { assessment: a }))
    expect(html).toContain('data-holding-up')
    expect(html).toContain('Elemental resistances capped.')
    const gaps = html.slice(html.indexOf('data-gaps'))
    expect(gaps.indexOf('Largest hit is small.')).toBeLessThan(gaps.indexOf('Chaos resistance 53 of 75.'))
    expect(gaps).toContain('>critical</span>')
    expect(renderToStaticMarkup(createElement(HoldingUp, { assessment: { strengths: [], weaknesses: [] } }))).toContain('No gaps found.')
  })
})
