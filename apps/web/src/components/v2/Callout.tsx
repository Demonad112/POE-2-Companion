import type { HTMLAttributes, ReactNode } from 'react'
import { Icon } from './Icon'

/** Status panel: Holding up (good) or Gaps (warn). The title is the status word; the text names the numbers. */
export function Callout({
  tone,
  title,
  children,
  className,
  ...rest
}: Omit<HTMLAttributes<HTMLDivElement>, 'title'> & { tone: 'good' | 'warn'; title: ReactNode; children: ReactNode }) {
  return (
    <div {...rest} className={className ? `callout ${className}` : 'callout'} data-tone={tone}>
      <Icon name={tone === 'good' ? 'holding-up' : 'gaps'} size={32} />
      <div>
        <p className="callout-title">{title}</p>
        <div className="callout-text">{children}</div>
      </div>
    </div>
  )
}

export function CalloutList({ children }: { children: ReactNode }) {
  return <div className="callout-list">{children}</div>
}
