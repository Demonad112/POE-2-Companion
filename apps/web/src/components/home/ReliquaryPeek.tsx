'use client'

import dynamic from 'next/dynamic'
import Link from '@/components/shared/Link'

/** Same boxes as ReliquaryPeekHand, empty: nothing moves when the hand arrives. */
function EmptyHand() {
  return (
    <div className="rp-body" aria-hidden="true">
      <p className="rp-count">&nbsp;</p>
      <div className="rp-fan" />
      <div className="rp-totals">
        <div>
          <div className="rp-label">&nbsp;</div>
          <div className="rp-value">&nbsp;</div>
        </div>
      </div>
    </div>
  )
}

/**
 * The cards load after the page: Home's first load stays inside its budget, and a returning player never sees an empty
 * hand first. If they can't load (offline, or just after a deploy) the panel stays blank instead of taking Home down.
 */
const Hand = dynamic(() => import('./ReliquaryPeekHand').catch(() => ({ default: EmptyHand })), { ssr: false, loading: EmptyHand })

/** Home's look at the Campaign Reliquary, under the progress line. */
export function ReliquaryPeek() {
  return (
    <section className="reliquary-peek" aria-labelledby="reliquary-peek-title" data-testid="reliquary-peek">
      <div className="rp-head">
        <h2 id="reliquary-peek-title" className="rp-title">
          Campaign Reliquary
        </h2>
        <Link href="/reliquary" className="btn btn-quiet">
          Open deck
        </Link>
      </div>
      <Hand />
    </section>
  )
}
