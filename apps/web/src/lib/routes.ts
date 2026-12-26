/**
 * F3: the site's page routes, as their first path segment ('' is Home). The sitemap and the client error beacon read
 * this list; the Worker keeps its own copy (`ERR_ROUTES` in worker/errBeacon.ts, which can't import from src), and
 * test/errBeacon.test.ts keeps the two equal. test/sitemap.test.ts checks that every `app/<route>/page.tsx` is here.
 */
export const SITE_ROUTES = [
  '',
  'start',
  'campaign',
  'reliquary',
  'builds',
  'checklist',
  'atlas',
  'dashboard',
  'character',
  'methodology',
  'trade',
  'whats-new',
] as const

export type SiteRoute = (typeof SITE_ROUTES)[number]
