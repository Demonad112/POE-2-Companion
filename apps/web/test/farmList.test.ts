import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { FARM_MECHANICS, FarmList, strategiesFor } from '@/components/farm/FarmList'
import { farmingStrategies, rankedStrategies } from '@/data/strategies'
import { TIER_LISTS_10 } from '@/data/sourceMeta'
import { atlasClusters } from '@/data/atlasTree'
import { isShown } from '@/lib/visibleRows'

const ORDER = [
  'expedition-runes-of-aldur',
  'abyss-amanamu',
  'boss-rush-tablet-rush',
  'ritual-city',
  'breach-genesis-budget',
  'delirium-lineage-rush',
  'breach-rares',
  'trial-of-chaos-soul-cores',
  'currency-abyss-hardwell',
  'vaal-temple-atziri',
]
const HIDDEN = ['breach-delirium-200', 'abyss-delirium-ritual-hybrid', 'forbidden-rites-ritual', 'azmerian-wisps']

describe('Farm list (finish plan, batch 6)', () => {
  const html = renderToStaticMarkup(createElement(FarmList))

  it('ranks exactly the ten strategies with a 1.0 source, best first', () => {
    expect(rankedStrategies.map((s) => s.id)).toEqual(ORDER)
    expect(rankedStrategies.map((s) => s.tier).join('')).toBe('SSAABBBBCC')
    expect([...html.matchAll(/<li id="([^"]+)"/g)].map((m) => m[1])).toEqual(ORDER)
  })

  it('leaves the four unsourced strategies out, with their ids kept in the data', () => {
    for (const id of HIDDEN) {
      const s = farmingStrategies.find((x) => x.id === id)
      expect(s, id).toBeTruthy()
      expect(html, id).not.toContain(s!.name.replace('&', '&amp;'))
    }
  })

  it('shows the summary by default, and no unsourced investment or risk rating', () => {
    const text = html.replace(/&#x27;/g, "'").replace(/&amp;/g, '&')
    for (const s of rankedStrategies) expect(text, s.id).toContain(s.summary!)
    expect(text).not.toMatch(/\b(invest|farm risk)\b|div\s*\/\s*hr/i)
  })

  it('names at least two dated tier lists for each rank', () => {
    for (const s of rankedStrategies) {
      expect(s.source.tierLists!.length, s.id).toBeGreaterThanOrEqual(2)
      for (const id of s.source.tierLists!) expect(html).toContain(TIER_LISTS_10[id as keyof typeof TIER_LISTS_10].url)
    }
  })
})

// #243: a row whose mechanic has shown Atlas clusters links to them.
describe('Farm list Atlas links', () => {
  const html = renderToStaticMarkup(createElement(FarmList))
  const row = (id: string) => html.slice(html.indexOf(`<li id="${id}"`)).split('</li>')[0]!

  it.each([
    ['expedition-runes-of-aldur', 'expedition'],
    ['abyss-amanamu', 'abyss'],
    ['ritual-city', 'ritual'],
    ['breach-genesis-budget', 'breach'],
    ['delirium-lineage-rush', 'delirium'],
    ['breach-rares', 'breach'],
    ['currency-abyss-hardwell', 'abyss'],
  ])('%s opens %s', (id, mechanic) => {
    expect(row(id)).toMatch(new RegExp(`href="/atlas/?\\?mechanic=${mechanic}"`))
    expect(row(id)).toContain('See its Atlas nodes')
    expect(atlasClusters.some((c) => isShown(c) && c.group === 'mechanic-subtree' && c.mechanic === mechanic)).toBe(true)
  })

  it('leaves the link off a row with no Atlas mechanic', () => {
    for (const id of ['boss-rush-tablet-rush', 'trial-of-chaos-soul-cores', 'vaal-temple-atziri']) {
      expect(row(id), id).not.toContain('Atlas nodes')
    }
  })
})

// F3: filtering by a mechanic keeps the published order, and no choice is empty.
describe('Farm list mechanic filter', () => {
  it('offers only mechanics a shown strategy has', () => {
    expect(FARM_MECHANICS).toEqual(['abyss', 'breach', 'expedition', 'ritual', 'delirium'])
    for (const m of FARM_MECHANICS) expect(strategiesFor(m).length, m).toBeGreaterThan(0)
  })

  it('keeps the published order, and clearing it restores the whole list', () => {
    expect(strategiesFor('abyss').map((s) => s.id)).toEqual(['abyss-amanamu', 'currency-abyss-hardwell'])
    expect(strategiesFor(null)).toBe(rankedStrategies)
  })
})
