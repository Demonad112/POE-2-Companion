'use client'

import { dataFailures, useDataFailures } from '@/lib/dataFailures'

export function RetryButton() {
  return (
    <button type="button" className="btn btn-secondary btn-sm" onClick={dataFailures.retry}>
      Retry
    </button>
  )
}

/** One line naming the data files that did not load. Nothing when all of them did. */
export function DataFailures() {
  const failed = useDataFailures()
  if (!failed.length) return null
  return (
    <p role="alert" data-testid="data-failures" className="flex flex-wrap items-center gap-2 text-sm text-warn">
      <span>Couldn&apos;t load {failed.join(', ')}, so what needs it is off.</span>
      <RetryButton />
    </p>
  )
}
