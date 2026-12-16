import type { ReactNode } from 'react'
import Link from 'next/link'
import { BASE_PATH } from '@/lib/basePath'
import { Badge } from './Badge'

export type TopNavLink = { href: string; label: ReactNode; current?: boolean }

/**
 * Desktop top bar shell: logo and two-line wordmark, the section links (one `current`), then the search, patch and
 * account slots. Behaviour (search dialog, NavMenu, endgame menu, view transitions) is supplied by the caller in the
 * slots. Below 980px the links and search hide; phones keep the bottom tab bar.
 */
export function TopNav({
  links,
  search,
  patch,
  account,
  brandHref = '/',
}: {
  links: readonly TopNavLink[]
  search?: ReactNode
  /** Patch string, shown in the solid Badge. */
  patch?: ReactNode
  /** The account slot (hosts the existing NavMenu). */
  account?: ReactNode
  brandHref?: string
}) {
  return (
    <header className="topnav">
      <div className="topnav-in">
        <Link className="topnav-brand" href={brandHref}>
          {/* eslint-disable-next-line @next/next/no-img-element -- the static site logo */}
          <img src={`${BASE_PATH}/icon.svg`} alt="" width={36} height={36} />
          <span className="wordmark">
            PoE2 Endgame
            <br />
            Companion
          </span>
        </Link>
        <nav className="topnav-links" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={l.current ? 'page' : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        {search ?? null}
        {patch != null ? <Badge tone="solid">{patch}</Badge> : null}
        {account ?? null}
      </div>
    </header>
  )
}
