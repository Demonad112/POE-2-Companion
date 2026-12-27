import { ReliquaryCard } from '@/components/reliquary/ReliquaryCard'
import { RELIQUARY_CARDS } from '@/data/reliquary'

/** The next step's Reliquary card, in full colour. Loaded after the page, because the card data is not in Home's first load. */
export default function NextCard({ id }: { id: string }) {
  const card = RELIQUARY_CARDS.find((c) => c.id === id)
  return card ? <ReliquaryCard card={card} lit={false} mark="next" size="binder" /> : null
}
