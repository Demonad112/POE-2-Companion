import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FARM_LIST_PUBLIC, FARM_PUBLIC, isFarmHref, withoutFarmPlanner, withoutHiddenFarm } from '@/lib/farmAvailability'
import { MORE_SECTIONS, PRIMARY_LINKS } from '@/components/layout/navLinks'
import { rankedStrategies } from '@/data/strategies'
import { searchIndex } from '@/lib/searchIndex'
import { TREE } from '@/lib/companionTree'
import { SITE_DESCRIPTION } from '@/lib/structuredData'
import sitemap from '../src/app/sitemap'

describe('Farm switches', () => {
  it('matches dashboard hrefs only', () => {
    for (const h of ['/dashboard', '/dashboard/', '/dashboard#xesht', '/dashboard/#farm-x', '/dashboard?a=1']) expect(isFarmHref(h), h).toBe(true)
    for (const h of ['/', '/atlas', '/checklist#dashboard', '/dashboards']) expect(isFarmHref(h), h).toBe(false)
    const links = [{ href: '/atlas' }, { href: '/dashboard' }]
    expect(withoutHiddenFarm(links)).toHaveLength(FARM_PUBLIC || FARM_LIST_PUBLIC ? 2 : 1)
    expect(withoutFarmPlanner(links)).toHaveLength(FARM_PUBLIC ? 2 : 1)
  })

  // The ranked list is live (Addy, 2026-12-27) while the planner stays on hold.
  it('has the list on and the planner off', () => {
    expect(FARM_LIST_PUBLIC).toBe(true)
    expect(FARM_PUBLIC).toBe(false)
  })

  it.runIf(FARM_LIST_PUBLIC)('leads to the list from the More sheet, sitemap, companion and search', () => {
    expect(MORE_SECTIONS.flatMap((s) => s.links).filter((l) => isFarmHref(l.href)).map((l) => l.label)).toEqual(['Farm'])
    expect(sitemap().filter((e) => /\/dashboard\/$/.test(e.url))).toHaveLength(1)
    expect(TREE.farm.text).not.toBe('')
    expect(TREE.plan.choices.some((c) => c.href === '/dashboard/')).toBe(true)
  })

  it.runIf(FARM_LIST_PUBLIC && !FARM_PUBLIC)('finds only the page and the ten strategies there: no bosses, meta builds or Farm-only mistakes', () => {
    expect(searchIndex.filter((e) => isFarmHref(e.href)).map((e) => e.id).sort()).toEqual(['farm', ...rankedStrategies.map((s) => s.id)].sort())
  })

  it.runIf(!FARM_PUBLIC)('keeps the planner out of the header, the install shortcuts and the site description', () => {
    expect(PRIMARY_LINKS.map((l) => l.href)).toEqual(['/campaign', '/checklist', '/atlas', '/character', '/trade'])
    const manifest = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'))
    expect(manifest.shortcuts.map((s: { url: string }) => s.url)).not.toContain('./dashboard/')
    expect(manifest.description).not.toMatch(/dashboard/i)
    expect(SITE_DESCRIPTION).not.toMatch(/dashboard/i)
  })

  it('still finds the visible guides', () => {
    expect(searchIndex.some((e) => e.href === '/checklist')).toBe(true)
    expect(searchIndex.some((e) => e.href.startsWith('/atlas'))).toBe(true)
  })
})
