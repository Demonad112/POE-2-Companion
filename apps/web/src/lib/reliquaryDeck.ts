import type { ReliquaryCardData } from '@/data/reliquary'
import { pickedOptions } from '@/lib/reliquary'

export type ActFilter = 'all' | '1' | '2' | '3' | '4' | '5' | '6'
export type StatusFilter = 'all' | 'lit' | 'missing'

/**
 * The deck under the two filters. `kept` holds cards tapped while the current filter was on: they stay in place, lit or
 * dimmed under the player's finger, until the filter changes, so a wrong tap can be tapped back.
 */
export function filterDeck(
  cards: readonly ReliquaryCardData[],
  lit: ReadonlySet<string>,
  act: ActFilter,
  status: StatusFilter,
  kept: ReadonlySet<string> = new Set(),
): ReliquaryCardData[] {
  return cards.filter(
    (c) => (act === 'all' || c.act === Number(act)) && (status === 'all' || kept.has(c.id) || lit.has(c.id) === (status === 'lit')),
  )
}

/** How many of the card's picks are still open. 0 for a card without a pick. */
export function openPicks(card: ReliquaryCardData, picks?: readonly (number | null)[]): number {
  return (card.choices?.length ?? 0) - pickedOptions(card, picks).length
}

/** The card the inspector shows: the player's own selection, else the newest card in the hand, else the first card. */
export function inspectedCard(
  cards: readonly ReliquaryCardData[],
  hand: readonly ReliquaryCardData[],
  selectedId: string | null,
): ReliquaryCardData {
  return cards.find((c) => c.id === selectedId) ?? hand.at(-1) ?? cards[0]!
}
