import type { ReactNode } from 'react'

export type BadgeTone = 'gold' | 'good' | 'warn' | 'solid'

/** Small rounded label: a cost, a payoff, a count or a status word. Gold by default; `solid` is the patch badge. */
export function Badge({ tone = 'gold', children, className }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span className={className ? `badge ${className}` : 'badge'} data-tone={tone === 'gold' ? undefined : tone}>
      {children}
    </span>
  )
}
