import { CardFan } from '@/components/reliquary/CardFan'
import { ReliquaryCard } from '@/components/reliquary/ReliquaryCard'
import { RELIQUARY_CARDS } from '@/data/reliquary'
import { useReliquary } from '@/hooks/useReliquary'
import { litCards } from '@/lib/reliquary'
import { totalsRow } from '@/lib/reliquaryTotals'

/** How many cards the hand shows; the fan adds "+N" for the rest. */
const PEEK_MAX = 5
/** What an empty hand shows, dimmed: the first cards of Act 1. */
const FIRST_CARDS = RELIQUARY_CARDS.slice(0, 3)

/** The part of Home's Reliquary panel that needs the saved ticks: the count, the newest lit cards and the four totals. */
export default function ReliquaryPeekHand() {
  const { lit, picks, totals } = useReliquary()
  return (
    <div className="rp-body">
      <p className="rp-count">
        <strong>
          {totals.lit} / {totals.total}
        </strong>{' '}
        {totals.lit === 0 ? 'lit. Tick your first reward.' : 'reward cards lit'}
      </p>
      <div className="rp-fan">
        <CardFan
          cards={litCards(lit)}
          picks={picks}
          size="peek"
          max={PEEK_MAX}
          label="Your newest lit cards"
          empty={
            <div className="rp-empty">
              {FIRST_CARDS.map((card) => (
                <ReliquaryCard key={card.id} card={card} lit={false} size="peek" />
              ))}
            </div>
          }
        />
      </div>
      <dl className="rp-totals">
        {totalsRow(totals).map(({ key, label, value }) => (
          <div key={key}>
            <dt className="rp-label">{label}</dt>
            <dd className="rp-value">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
