import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FARM_LIST_PUBLIC, FARM_PUBLIC } from '@/lib/farmAvailability'
import { BUILDS_PUBLIC, START_PUBLIC, isHiddenHref, withoutHidden } from '@/lib/pageAvailability'
import { MORE_SECTIONS, PHONE_TABS, PRIMARY_LINKS } from '@/components/layout/navLinks'
import { SHOWN_STATUS } from '@/data/dataStatus'
import { searchIndex } from '@/lib/searchIndex'
import { TREE } from '@/lib/companionTree'
import { getPrefs, parsePersisted } from '@/lib/storage'
import sitemap from '../src/app/sitemap'
import { metadata as startMeta } from '../src/app/start/page'
import { metadata as buildsMeta } from '../src/app/builds/page'

// Start here and Builds are hidden, not deleted: nothing a player can reach may lead to them.
describe('hidden pages', () => {
  it.runIf(!START_PUBLIC && !BUILDS_PUBLIC)('matches the two pages in every spelling, and nothing else', () => {
    for (const h of ['/start', '/start/', '/start/#stage', '/builds', '/builds/', '/builds?leaguestart=1']) expect(isHiddenHref(h), h).toBe(true)
    for (const h of ['/', '/starters', '/builds-old', '/campaign', '/character/#slot=reference', '/checklist#start']) expect(isHiddenHref(h), h).toBe(false)
    expect(withoutHidden([{ href: '/start' }, { href: '/atlas' }, { href: '/builds' }, { href: '/dashboard' }])).toHaveLength(FARM_PUBLIC || FARM_LIST_PUBLIC ? 2 : 1)
  })

  it.runIf(!START_PUBLIC && !BUILDS_PUBLIC)('stay out of the nav, search, status rows, sitemap and companion', () => {
    const nav = [...PRIMARY_LINKS, ...PHONE_TABS, ...MORE_SECTIONS.flatMap((s) => s.links)]
    const hrefs = [...nav, ...searchIndex, ...SHOWN_STATUS].map((x) => x.href ?? '')
    expect(hrefs.filter(isHiddenHref)).toEqual([])
    expect(sitemap().filter((e) => /\/(start|builds)\/$/.test(e.url))).toEqual([])
    for (const node of Object.values(TREE)) for (const c of node.choices) expect(isHiddenHref(c.href ?? '')).toBe(false)
    expect(startMeta.robots).toEqual({ index: false })
    expect(buildsMeta.robots).toEqual({ index: false })
  })

  it('leaves the header and phone bar in the agreed order', () => {
    expect(PRIMARY_LINKS.filter((l) => l.label !== 'Farm').map((l) => l.label)).toEqual(['Campaign', 'Checklist', 'Atlas', 'Character', 'Trade'])
    expect(PHONE_TABS.map((l) => l.short)).toEqual(['Home', 'Campaign', 'Checklist', 'Character'])
    const more = MORE_SECTIONS.flatMap((s) => s.links.map((l) => l.href))
    for (const href of ['/atlas', '/trade', '/methodology']) expect(more).toContain(href)
  })

  it('redirects old addresses, with and without the slash, temporarily', () => {
    const rows = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8')
      .split('\n')
      .filter((l) => l.trim() && !l.startsWith('#'))
      .map((l) => l.trim().split(/\s+/))
    for (const [from, to] of [['/start', '/campaign/'], ['/builds', '/character/#slot=reference']]) {
      expect(rows).toContainEqual([from, to, '302'])
      expect(rows).toContainEqual([`${from}/`, to, '302'])
    }
  })

  it('still loads a save made on those pages', () => {
    const saved = parsePersisted(JSON.stringify({ version: 1, campaign: { doneStepIds: ['x'] }, prefs: { playerStage: 'farming', chosenBuildId: 'lich-despair-96' } }))
    expect(getPrefs(saved)).toMatchObject({ playerStage: 'farming', chosenBuildId: 'lich-despair-96' })
    expect(saved.campaign?.doneStepIds).toEqual(['x'])
  })
})
