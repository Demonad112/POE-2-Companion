import { ReliquaryCard } from '@/components/reliquary/ReliquaryCard'
import { useReliquary } from '@/hooks/useReliquary'
import { litCards } from '@/lib/reliquary'
import { totalsRow } from '@/lib/reliquaryTotals'

/** How many of the newest claimed cards the row shows. */
const NEWEST = 3

/** The part of Home's Reliquary row that needs the saved claims: the newest cards, the count and the totals above zero. */
export default function ReliquaryRowHand() {
  const { lit, picks, totals } = useReliquary()
  const newest = litCards(lit).slice(-NEWEST)
  const gained = totalsRow(totals).filter((t) => t.value !== '0')
  return (
    <>
      {newest.length > 0 ? (
        <ul className="rr-cards" aria-label="Your newest cards">
          {newest.map((card) => (
            <li key={card.id}>
              <ReliquaryCard card={card} lit picks={picks[card.id]} size="deal" />
            </li>
          ))}
        </ul>
      ) : null}
      <p className="rr-count">
        <strong>
          {totals.lit} / {totals.total}
        </strong>{' '}
        claimed{totals.lit === 0 ? '. Claim your first reward and its card lands here.' : ''}
      </p>
      {gained.length > 0 ? (
        <dl className="rr-totals">
          {gained.map(({ key, label, value }) => (
            <div key={key}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </>
  )
}
