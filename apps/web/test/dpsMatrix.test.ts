/**
 * Phase C: the Damage tab leads with the primary skill (C1) and lists every other skill once as a compact row scaled
 * to it, split by damage type, with a gold bar only when the code carries no split (C2).
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { DpsSummary, SkillDamage } from '@poe2/core'
import { DpsMatrix } from '@/components/DpsMatrix'

const skill = (name: string, dps: number, split: [string, number][], extra: Partial<SkillDamage> = {}): SkillDamage =>
  ({
    name, dps, dotDps: 0, totalDps: dps, isDotOnly: false, rate: 1.7, hitRate: null, effectiveRate: 1.7, critChance: 91.5, critMultiplier: 4.01,
    hitChance: null, projectiles: null, forks: null, aoeRadius: null, damageSplit: split.map(([type, percent]) => ({ type, percent })), dotSplit: [],
    dominantType: null, provenance: 'pob-export', gems: [], useRates: null, ...extra,
  }) as SkillDamage

const primary = skill('Storm Wave', 420111, [['physical', 5.3], ['fire', 5], ['cold', 35.3], ['lightning', 54.4]])
const dps = {
  skills: [primary, skill('Hollow Resonance', 291909, [['cold', 40], ['lightning', 60]], { provenance: 'pob-calc' }), skill('Projectile', 222835, [])],
  primary,
  primarySource: 'export-main',
  hitSkills: [] as SkillDamage[],
  supportSkills: [],
  provenance: 'pob-export',
  unresolved: null,
} as unknown as DpsSummary
dps.hitSkills = dps.skills

const damage = { rows: [{ tier: 16, areaLevel: 80, life: 1, ttk: 0.2, score: 90, grade: 'S' }] } as never

import { isCalculating } from '../src/components/character/tabs/EngineStatus'

describe('Damage tab skill panels (Phase C)', () => {
  const html = renderToStaticMarkup(createElement(DpsMatrix, { dps, damage }))

  it('leads with the primary skill: name, the split in words from core, hit DPS and three stat tiles (C1)', () => {
    expect(html).toContain('data-primary-skill')
    expect(html).toContain('Storm Wave')
    expect(html).toContain('Mostly lightning, with a heavy cold share. A tier 16 rare dies in 0.20 s.')
    expect(html).toContain('420,111')
    expect(html).toContain('Physical and fire are 5% each.')
    expect(html).toContain('Read from code')
    for (const label of ['Damage over time', 'Hits per second', 'Crit chance']) expect(html).toContain(label)
  })

  it('lists each other skill once, never the primary again, labelled by source (C2)', () => {
    const rows = html.match(/data-skill="[^"]+"/g)
    expect(rows).toEqual(['data-skill="Hollow Resonance"', 'data-skill="Projectile"'])
    expect(html).toContain('PoB calc')
    expect(html).toContain('of listed, no split in code')
    expect(html).toContain('Gold bars: the code carries no damage split for that skill.')
    expect(html).toContain('others calculated by PoB')
  })

  it('sets the percentage over a small segment too, for CSS to hide where it does not fit (C1)', () => {
    expect(html).toMatch(/data-minor="" data-seg="physical"><span class="dm-seg-pct">5.3%<\/span>/)
    expect(html).toMatch(/data-minor="" data-seg="fire"><span class="dm-seg-pct">5%<\/span>/)
  })

  it("points a primary without a split at the est. mix only while that mix is shown", () => {
    const bare = skill('Storm Wave', 420111, [])
    const one = { ...dps, skills: [bare], hitSkills: [bare], primary: bare } as DpsSummary
    const without = renderToStaticMarkup(createElement(DpsMatrix, { dps: one }))
    expect(without).toContain('The code carries no damage split for this skill.')
    expect(without).not.toContain('est. mix')
    const withMix = renderToStaticMarkup(createElement(DpsMatrix, { dps: one, estMixBelow: true }))
    expect(withMix).toContain('see the ≈ est. mix under Damage per skill.')
  })

  it('with no other skill in the code, says the code has no number for one, not that none deals damage (C8)', () => {
    const bare = skill('Storm Wave', 420111, [])
    const one = { ...dps, skills: [bare], hitSkills: [bare], primary: bare } as DpsSummary
    const out = renderToStaticMarkup(createElement(DpsMatrix, { dps: one }))
    expect(out).not.toContain('No other skill in this code deals damage')
    expect(out).toContain('The code gives no damage number for another skill.')
  })

  it('with no hitting skill at all, says that instead of naming "another" skill, and leaves the title to the list below', () => {
    const none = { ...dps, skills: [], hitSkills: [], primary: null } as unknown as DpsSummary
    const out = renderToStaticMarkup(createElement(DpsMatrix, { dps: none }))
    expect(out).toContain('The code gives no hit damage for any skill.')
    expect(out).not.toContain('another skill')
    expect(out).not.toContain('Damage per skill')
  })

  it('while the calculator runs, says so instead of calling the figures missing (CHAR-18)', () => {
    const bare = skill('Storm Wave', 420111, [])
    const one = { ...dps, skills: [bare], hitSkills: [bare], primary: bare } as DpsSummary
    const out = renderToStaticMarkup(createElement(DpsMatrix, { dps: one, calculating: true }))
    expect(out).toContain('Calculating the other skills…')
    expect(out).toContain('Calculating the damage split…')
    expect(out).not.toContain('The code gives no')
    expect(out).not.toContain('The code carries no')
  })

  it('counts as calculating until the engine has answered and the analysis has its figures (CHAR-18)', () => {
    const code = { source: 'pob-export', engine: null } as const
    expect(isCalculating(code, { status: 'loading', where: 'browser' })).toBe(true)
    expect(isCalculating(code, { status: 'ready' } as never)).toBe(true)
    expect(isCalculating({ ...code, engine: {} as never }, { status: 'ready' } as never)).toBe(false)
    expect(isCalculating(code, { status: 'error', message: 'x', where: 'browser' })).toBe(false)
    expect(isCalculating(code, { status: 'tap' })).toBe(false)
  })
})
