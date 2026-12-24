import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FARM_PUBLIC, isFarmHref, withoutHiddenFarm } from '@/lib/farmAvailability'
import { MORE_SECTIONS, PRIMARY_LINKS } from '@/components/layout/navLinks'
import { searchIndex } from '@/lib/searchIndex'
import { TREE } from '@/lib/companionTree'
import { SITE_DESCRIPTION } from '@/lib/structuredData'
import sitemap from '../src/app/sitemap'

// Farm hold (1.0): no active discovery entry point may lead to /dashboard/ while FARM_PUBLIC is false.
describe('Farm hold', () => {
  it('matches dashboard hrefs only', () => {
    for (const h of ['/dashboard', '/dashboard/', '/dashboard#xesht', '/dashboard/#farm-x', '/dashboard?a=1']) expect(isFarmHref(h), h).toBe(true)
    for (const h of ['/', '/atlas', '/checklist#dashboard', '/dashboards']) expect(isFarmHref(h), h).toBe(false)
    expect(withoutHiddenFarm([{ href: '/atlas' }, { href: '/dashboard' }])).toHaveLength(FARM_PUBLIC ? 2 : 1)
  })

  it.runIf(!FARM_PUBLIC)('keeps Farm out of nav, search, sitemap, the companion and the install shortcuts', () => {
    expect([...PRIMARY_LINKS, ...MORE_SECTIONS.flatMap((s) => s.links)].filter((l) => isFarmHref(l.href))).toEqual([])
    expect(searchIndex.filter((e) => isFarmHref(e.href)).map((e) => e.id)).toEqual([])
    expect(sitemap().filter((e) => /\/dashboard\/$/.test(e.url))).toEqual([])
    for (const [id, node] of Object.entries(TREE)) for (const c of node.choices) expect(c.href ?? '', id).not.toMatch(/dashboard/)
    const manifest = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'))
    expect(manifest.shortcuts.map((s: { url: string }) => s.url)).not.toContain('./dashboard/')
    expect(manifest.description).not.toMatch(/dashboard/i)
    expect(SITE_DESCRIPTION).not.toMatch(/dashboard/i)
  })

  it.runIf(!FARM_PUBLIC)('still finds the visible guides', () => {
    expect(PRIMARY_LINKS.map((l) => l.href)).toEqual(expect.arrayContaining(['/checklist', '/atlas', '/trade']))
    expect(searchIndex.some((e) => e.href === '/checklist')).toBe(true)
    expect(searchIndex.some((e) => e.href.startsWith('/atlas'))).toBe(true)
  })
})
