/**
 * Farm hold (1.0): the Farm planner has 1.0 tablet rules but unverified modifier values and returns, so the planner, Quick Picks, rankings, bosses, meta and
 * milestones are off public view until their 1.0 rules are verified. This is the one switch: every discovery entry
 * point (nav, footer, Home, search, sitemap, 404, companion, build page) and the /dashboard/ route read it.
 * The planner source, its reference data and saved loadouts (`state.farm`, `state.dashboard`) are kept as they are,
 * so flipping this back to `true` restores the old dashboard. The e2e specs for the planner skip while it is false.
 */
export const FARM_PUBLIC: boolean = false

/** The dashboard route, without a base path. */
export const FARM_HREF = '/dashboard'

/** True when `href` points at the Farm dashboard (with or without a trailing slash, hash or query). */
export function isFarmHref(href: string): boolean {
  return /^\/dashboard(\/|$|#|\?)/.test(href)
}

/** `items` without the ones that link to Farm while it is on hold. */
export function withoutHiddenFarm<T extends { href: string }>(items: readonly T[]): T[] {
  return FARM_PUBLIC ? [...items] : items.filter((i) => !isFarmHref(i.href))
}
