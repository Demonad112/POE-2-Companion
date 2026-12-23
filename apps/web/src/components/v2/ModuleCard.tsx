import { Children, type AnchorHTMLAttributes, type ReactNode } from 'react'
import Link from '@/components/shared/Link'
import { Icon, type IconName } from './Icon'

/** The faint constellation in a module card's corner (design system ModuleCard preview, verbatim). */
function ModuleDeco() {
  return (
    <svg className="module-deco" viewBox="0 0 170 140" fill="none" aria-hidden="true">
      <circle cx="128" cy="40" r="34" stroke="#e3b341" strokeOpacity=".14" />
      <circle cx="128" cy="40" r="62" stroke="#e3b341" strokeOpacity=".1" />
      <circle cx="128" cy="40" r="92" stroke="#e3b341" strokeOpacity=".07" />
      <path d="M48 22 92 36 108 78 126 92 118 120" stroke="#e3b341" strokeOpacity=".45" />
      <g fill="#e3b341">
        <path d="M48 16q0 6 6 6-6 0-6 6 0-6-6-6 6 0 6-6Z" />
        <circle cx="92" cy="36" r="2.2" />
        <path d="M108 72q0 6 6 6-6 0-6 6 0-6-6-6 6 0 6-6Z" fillOpacity=".9" />
        <circle cx="126" cy="92" r="2.2" />
        <path d="M118 114q0 6 6 6-6 0-6 6 0-6-6-6 6 0 6-6Z" />
      </g>
    </svg>
  )
}

export type ModuleCardProps = {
  icon: IconName
  title: ReactNode
  /** One line, at most ~60 characters. */
  desc: ReactNode
  /** A count with its noun ("13 saved"). */
  count: ReactNode
  href: string
  /** The verb on the card's foot ("Open checklist"). */
  action?: string
  /** View-transition name on the title, matching the tool page's PageHeader `data-vt`. */
  vt?: string
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'title' | 'children'>

/**
 * Home launcher for a tool. The whole card is the link; its foot says what the tap does. Other anchor
 * attributes (`data-pulse`, `data-linkable`) pass through to the link.
 */
export function ModuleCard({ icon, title, desc, count, href, action = 'Open', vt, className, ...rest }: ModuleCardProps) {
  return (
    <Link {...rest} className={className ? `module-card ${className}` : 'module-card'} href={href}>
      <ModuleDeco />
      <span className="module-icon">
        <Icon name={icon} />
      </span>
      <h2 data-vt={vt} className="module-title">
        {title}
      </h2>
      <p className="module-desc">{desc}</p>
      <div className="module-foot">
        <span className="count">{count}</span>
        <span className="module-launch">
          {action} <span aria-hidden="true">→</span>
        </span>
      </div>
    </Link>
  )
}

/**
 * The gold thread rail with one node per card, above the module grid. Columns come from the CSS (`--cols`: 4 on
 * desktop, 2 at 980px and below), so it is laid out for four cards. `--n` gives the desktop column count when fewer
 * cards show (Home while Farm is on hold).
 */
export function ThreadRail({ children }: { children: ReactNode }) {
  const n = Children.count(children)
  return (
    <div style={{ ["--n" as string]: n }}>
      <div className="thread-rail" aria-hidden="true">
        {Array.from({ length: n }, (_, i) => (
          <span key={i} className="thread-node" />
        ))}
      </div>
      <div className="module-grid">{children}</div>
    </div>
  )
}
