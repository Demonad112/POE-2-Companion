'use client'

import type { HTMLAttributes, ReactNode } from 'react'
import { useFirstView } from '@/hooks/useFirstView'
import { clampPercent } from './Meter'

/** Share done, 0–100; 0 when there is nothing to do. */
export const progressPercent = (done: number, total: number): number => (total > 0 ? clampPercent((done / total) * 100) : 0)

/**
 * One-line progress under the Home hero: dot, the next goal with its count, a thin track and an optional Badge
 * (pass one only when it says something true).
 */
export function ProgressStrip({
  label,
  done,
  total,
  badge,
  className,
  ...rest
}: Omit<HTMLAttributes<HTMLDivElement>, 'children'> & { label: ReactNode; done: number; total: number; badge?: ReactNode }) {
  const seen = useFirstView<HTMLDivElement>()
  return (
    <div {...rest} ref={seen} className={className ? `progress-strip ${className}` : 'progress-strip'}>
      <span className="ps-dot" aria-hidden="true" />
      <span>
        {label} · <span className="ps-count">{done}/{total}</span>
      </span>
      <span className="meter-track" aria-hidden="true">
        <span className="meter-fill" data-tone="gold" style={{ width: `${progressPercent(done, total)}%` }} />
      </span>
      {badge ?? null}
    </div>
  )
}
