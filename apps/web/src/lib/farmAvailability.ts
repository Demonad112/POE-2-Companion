/**
 * Farm hold (1.0): the Farm planner has 1.0 tablet rules but unverified modifier values and returns, so the planner, Quick Picks, rankings, bosses, meta and
 * milestones are off public view until their 1.0 rules are verified. The header, Home, search, build page and the
 * /dashboard/ route read this switch; the ranked list has its own (`FARM_LIST_PUBLIC`).
 * The planner source, its reference data and saved loadouts (`state.farm`, `state.dashboard`) are kept as they are,
 * so flipping this back to `true` restores the old dashboard. The e2e specs for the planner skip while it is false.
 */
export const FARM_PUBLIC: boolean = false

/**
 * The ranked list of sourced strategies on /dashboard/ (Addy, 2026-12-27). On its own switch so it can show while the
 * planner is on hold. It opens the More sheet, footer, search, sitemap, 404 and companion links to the page.
 */
export const FARM_LIST_PUBLIC: boolean = true

/** The dashboard route, without a base path. */
export const FARM_HREF = '/dashboard'

/** True when `href` points at the Farm dashboard (with or without a trailing slash, hash or query). */
export function isFarmHref(href: string): boolean {
  return /^\/dashboard(\/|$|#|\?)/.test(href)
}

/** `items` without the ones that link to Farm while neither the list nor the planner is public. */
export function withoutHiddenFarm<T extends { href: string }>(items: readonly T[]): T[] {
  return FARM_PUBLIC || FARM_LIST_PUBLIC ? [...items] : items.filter((i) => !isFarmHref(i.href))
}

/** For places that only show Farm with its planner: the header's five links and Home's four cards. */
export function withoutFarmPlanner<T extends { href: string }>(items: readonly T[]): T[] {
  return FARM_PUBLIC ? [...items] : items.filter((i) => !isFarmHref(i.href))
}
