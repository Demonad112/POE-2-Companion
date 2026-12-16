import type { HTMLAttributes, ReactNode } from 'react'

/**
 * Section card with its title row ("Resistances & Cap"). `aside` sits at the right of the row (a HitChain, a Badge)
 * outside the heading, so the heading's name stays the title alone.
 */
export function V2Card({
  title,
  aside,
  children,
  className,
  ...rest
}: Omit<HTMLAttributes<HTMLElement>, 'title'> & { title: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <section {...rest} className={className ? `v2-card ${className}` : 'v2-card'}>
      <div className="v2-card-title">
        <h2>{title}</h2>
        {aside != null ? <div style={{ marginLeft: 'auto' }}>{aside}</div> : null}
      </div>
      {children}
    </section>
  )
}
