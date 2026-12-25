/**
 * Pages that are hidden, not deleted: Start here and Builds (Addy, 2026-12-24). Same pattern as `FARM_PUBLIC`
 * (lib/farmAvailability.ts): every way in (header, phone bar, More, footer, search, status rows, sitemap) reads this
 * file. The routes still build, and public/_redirects sends their addresses to Campaign and to Character's builds.
 * To bring one back: flip its flag and remove its rows from public/_redirects.
 */
import { withoutHiddenFarm } from './farmAvailability'

export const START_PUBLIC: boolean = false
export const BUILDS_PUBLIC: boolean = false

/** True when `href` (no base path) opens a hidden page, with or without a trailing slash, hash or query. */
export function isHiddenHref(href: string): boolean {
  return (!START_PUBLIC && /^\/start(\/|$|#|\?)/.test(href)) || (!BUILDS_PUBLIC && /^\/builds(\/|$|#|\?)/.test(href))
}

/** `items` without the ones that link to a hidden page, Farm included while it is on hold. */
export function withoutHidden<T extends { href: string }>(items: readonly T[]): T[] {
  return withoutHiddenFarm(items).filter((i) => !isHiddenHref(i.href))
}
