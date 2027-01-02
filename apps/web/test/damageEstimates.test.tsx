/** C1: a fallback estimate says what it left out; the code's own figure says where it came from. */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DamageEstimates, type SkillEstimates } from '@/components/character/tabs/DamageEstimates'
import { damageChangeText } from '@/components/character/ItemBuilder'

const row = (group: number, name: string, over: object) => ({ group, name, value: 100, label: null, reason: null, unread: [] as string[], mix: null, ...over })
const render = (skills: ReturnType<typeof row>[]) =>
  renderToStaticMarkup(
    createElement(DamageEstimates, {
      estimates: { status: 'ready', links: [], showAnyway: () => {}, report: { state: 'calibrated', ratio: 1, errorPct: 0, mainGroup: 1, mainEstimate: 100, fullDpsHint: null, skills } } as unknown as SkillEstimates,
    }),
  )

describe('left-out modifiers (C1)', () => {
  it('lists three once each and keeps the rest behind "Show all"', () => {
    const html = render([row(2, 'Bolt', { label: '≈ est., calibrated', unread: ['line a', 'line a', 'line b', 'line c', 'line d'] })])
    expect(html).toContain('data-left-out="4"')
    expect(html).toContain('Show all 4')
    expect(html).toContain('may not affect that skill')
    expect(html.indexOf('line d')).toBeGreaterThan(html.indexOf('<summary'))
  })

  it('says nothing about omissions for the code’s own figure, or one that is hidden', () => {
    const html = render([row(1, 'Main', { unread: ['line a'] }), row(2, 'Hidden', { value: null, unread: ['line b'] })])
    expect(html).not.toContain('data-left-out')
    expect(html).toContain('from your code')
  })
})

describe('item swap lines (C4)', () => {
  it('gives a percentage only for the same skill', () => {
    expect(damageChangeText({ skill: 'A', before: 100, after: 125, pct: 25 })).toMatch(/→.*\+25\.0%/)
    expect(damageChangeText({ skill: 'A', before: 100, after: null, pct: null })).toMatch(/^removed/)
    expect(damageChangeText({ skill: 'B', before: null, after: 400, pct: null })).toMatch(/^added/)
    expect(damageChangeText({ skill: 'C', before: null, after: null, pct: null, ambiguous: true })).toMatch(/can’t be matched/)
  })
})
