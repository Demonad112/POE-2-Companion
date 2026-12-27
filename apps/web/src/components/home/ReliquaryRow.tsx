'use client'

import dynamic from 'next/dynamic'
import Link from '@/components/shared/Link'

/** The cards load after the page, to keep Home's first load small. The row has its full height already, and stays without them if they can't load. */
const Hand = dynamic(() => import('./ReliquaryRowHand').catch(() => ({ default: () => null })), { ssr: false })

/** Home's one line about the Reliquary, under the next step. The whole row is the link. */
export function ReliquaryRow() {
  return (
    <section className="reliquary-row" aria-labelledby="reliquary-row-title" data-testid="reliquary-peek">
      <div className="rr-body">
        <h2 id="reliquary-row-title" className="rr-title">
          Reliquary
        </h2>
        <Hand />
      </div>
      <Link href="/reliquary" className="rr-link">
        Open Reliquary <span aria-hidden="true">→</span>
      </Link>
    </section>
  )
}
