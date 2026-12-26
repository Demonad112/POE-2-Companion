import { describe, expect, it } from 'vitest'
import { RELIQUARY_CARDS } from '@/data/reliquary'
import { litCards } from '@/lib/reliquary'
import { filterDeck, inspectedCard, openPicks } from '@/lib/reliquaryDeck'

const ids = (cards: readonly { id: string }[]) => cards.map((c) => c.id)
const beira = 'campaign-a1-beira'
const oriana = 'campaign-a6-oriana'

describe('reliquary deck filters', () => {
  const lit = new Set([beira, oriana])

  it('shows every card by default and splits by act without losing one', () => {
    expect(filterDeck(RELIQUARY_CARDS, lit, 'all', 'all')).toHaveLength(26)
    const acts = (['1', '2', '3', '4', '5', '6'] as const).flatMap((a) => filterDeck(RELIQUARY_CARDS, lit, a, 'all'))
    expect(ids(acts)).toEqual(ids(RELIQUARY_CARDS))
  })

  it('combines act and status', () => {
    expect(ids(filterDeck(RELIQUARY_CARDS, lit, 'all', 'lit'))).toEqual([beira, oriana])
    expect(ids(filterDeck(RELIQUARY_CARDS, lit, '1', 'lit'))).toEqual([beira])
    expect(filterDeck(RELIQUARY_CARDS, lit, 'all', 'missing')).toHaveLength(24)
    expect(ids(filterDeck(RELIQUARY_CARDS, lit, '6', 'missing'))).not.toContain(oriana)
  })

  it('keeps a card tapped under a status filter, but only inside its act', () => {
    const kept = new Set([beira])
    expect(ids(filterDeck(RELIQUARY_CARDS, lit, 'all', 'missing', kept))).toContain(beira)
    expect(ids(filterDeck(RELIQUARY_CARDS, lit, '2', 'missing', kept))).not.toContain(beira)
  })
})

describe('reliquary picks and selection', () => {
  const card = (id: string) => RELIQUARY_CARDS.find((c) => c.id === id)!

  it('counts the picks a card still needs', () => {
    expect(openPicks(card(beira), undefined)).toBe(0)
    expect(openPicks(card('campaign-a3-venom-crypts'), undefined)).toBe(1)
    expect(openPicks(card('campaign-a3-venom-crypts'), [0])).toBe(0)
    expect(openPicks(card('campaign-a4-tattoos'), [null, 1])).toBe(2)
    expect(openPicks(card('campaign-a4-tattoos'), [0, 1, 0])).toBe(0)
  })

  it('inspects the selected card, else the newest in the hand, else the first', () => {
    expect(inspectedCard(RELIQUARY_CARDS, litCards(new Set([beira])), oriana).id).toBe(oriana)
    expect(inspectedCard(RELIQUARY_CARDS, litCards(new Set(['campaign-a2-kabala', beira])), null).id).toBe(beira)
    expect(inspectedCard(RELIQUARY_CARDS, [], 'not-a-card').id).toBe(RELIQUARY_CARDS[0]!.id)
  })
})
