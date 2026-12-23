import type { ReactNode } from 'react'
import Link from '@/components/shared/Link'
import { BASE_PATH } from '@/lib/basePath'
import { Badge } from './Badge'

export type TopNavLink = {
  href: string
  label: ReactNode
  current?: boolean
  /** Shown only where the label is hidden (compact mode); the label then names the link through `aria-label`. */
  icon?: ReactNode
}

/** One section link: `aria-current="page"` when current, the icon (if any) before the label. */
export function TopNavItem({ href, label, current, icon }: TopNavLink) {
  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      aria-label={icon != null && typeof label === 'string' ? label : undefined}
    >
      {icon != null ? (
        <>
          {icon}
          <span className="nav-label">{label}</span>
        </>
      ) : (
        label
      )}
    </Link>
  )
}

/**
 * Top bar: logo and two-line wordmark, the section links (one `current`), then the search, patch and account slots.
 * Behaviour (search dialog, NavMenu, endgame menu, view transitions) is supplied by the caller in the slots. The whole
 * bar is one navigation landmark named `label`. Below 980px the links and search hide; phones keep the bottom tab bar.
 */
export function TopNav({
  links,
  menu,
  search,
  status,
  patch,
  account,
  label = 'Main',
  dense = false,
  brandHref = '/',
}: {
  links: readonly TopNavLink[]
  /** After the links, inside the links row (the Endgame disclosure). */
  menu?: ReactNode
  search?: ReactNode
  /** After the search (the offline chip). */
  status?: ReactNode
  /** Patch string, shown in the solid Badge. */
  patch?: ReactNode
  /** The account slot (hosts the existing NavMenu). */
  account?: ReactNode
  label?: string
  /** Many links (wide screens only): the wordmark and the search text give way, the logo keeps the brand's name. */
  dense?: boolean
  brandHref?: string
}) {
  return (
    <nav className="topnav v2" aria-label={label} data-dense={dense ? '' : undefined}>
      <div className="topnav-in">
        <Link className="topnav-brand" href={brandHref} aria-label="PoE2 Endgame Companion">
          {/* eslint-disable-next-line @next/next/no-img-element -- the static site logo (public/images/logo.svg: `/icon.svg` is the favicon route, src/app/icon.svg) */}
          <img src={`${BASE_PATH}/images/logo.svg`} alt="" width={36} height={36} />
          <span className="wordmark text-gradient-gold">
            PoE2 <span className="wm-mid">Endgame</span>
            <span className="wm-end">
              <br />
              Companion
            </span>
          </span>
        </Link>
        <div className="topnav-links">
          {links.map((l) => (
            <TopNavItem key={l.href} {...l} />
          ))}
          {menu ?? null}
        </div>
        {search ?? null}
        {status ?? null}
        {patch != null ? <Badge tone="solid">{patch}</Badge> : null}
        {account ?? null}
      </div>
    </nav>
  )
}
