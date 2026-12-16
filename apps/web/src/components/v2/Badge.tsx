import type { HTMLAttributes, ReactNode } from 'react'

export type BadgeTone = 'gold' | 'good' | 'warn' | 'solid'

/** Small rounded label: a cost, a payoff, a count or a status word. Gold by default; `solid` is the patch badge. */
export function Badge({ tone = 'gold', children, className, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span {...rest} className={className ? `badge ${className}` : 'badge'} data-tone={tone === 'gold' ? undefined : tone}>
      {children}
    </span>
  )
}
