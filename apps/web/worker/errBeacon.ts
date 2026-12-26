/**
 * `POST /api/err`: an anonymous error beacon (0.6). The site sends `{ kind, route }` when something breaks for a
 * visitor; the Worker adds one to a per-day count for that pair, and that is all it keeps.
 *
 * No PII by construction: both fields come from fixed lists (anything else is rejected or folded into `other`), so a
 * message, URL, character name or user agent can never be stored. Nothing about the request (IP, headers, time of
 * day) is written either: only `day`, `err:<kind>:<route>` and a count.
 *
 * Pure and injected like shares.ts, so the vitest suite runs the same code as the Worker.
 */
import { API_CSP, json, readBody, utcDay, withHeaders, type Deps as ShareDeps } from './shares'

/** What broke. The client (src/lib/errBeacon.ts) sends only these. */
export const ERR_KINDS = ['render', 'uncaught', 'rejection', 'analyze', 'engine'] as const
export type ErrKind = (typeof ERR_KINDS)[number]

/**
 * First path segment the error happened under; anything else is counted as `other`. The page routes are the site's
 * `SITE_ROUTES` (src/lib/routes.ts); test/errBeacon.test.ts keeps the two lists equal.
 */
export const ERR_ROUTES = [
  'home',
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
  'other',
] as const
export type ErrRoute = (typeof ERR_ROUTES)[number]

export const ERR_MAX_BODY_BYTES = 512
/** The counter for every accepted beacon of a day, checked against the daily cap before the per-pair count. */
export const ERR_TOTAL = 'err:_total'

/** `?1` day, `?2` name, `?3` cap. No row comes back once the count is past the cap. */
export const BUMP_SQL =
  'INSERT INTO daily_counts (day, name, n) VALUES (?1, ?2, 1) ON CONFLICT(day, name) DO UPDATE SET n = n + 1 WHERE n <= ?3 RETURNING n'

/** Per-day named counters (D1 table `daily_counts`). Shared with the pob-link proxy's fetch cap. */
export interface CounterStore {
  /**
   * Adds one to `name` for `day` and returns the new count. With a `cap` the count stops at `cap` + 1: from there
   * nothing is written and any number above `cap` comes back.
   */
  bump(day: string, name: string, cap?: number): Promise<number>
}

export interface ErrDeps extends Pick<ShareDeps, 'securityHeaders'> {
  counters: CounterStore
  now: () => number
  /** Beacons accepted per UTC day; later ones are answered 204 and not counted, so the D1 write budget is bounded. */
  dailyCap: number
}

/** The `err:<kind>:<route>` counter name, or null when the body is not a beacon. */
export function errCounterName(input: unknown): string | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const o = input as Record<string, unknown>
  if (!ERR_KINDS.includes(o.kind as ErrKind)) return null
  const route: ErrRoute = ERR_ROUTES.includes(o.route as ErrRoute) ? (o.route as ErrRoute) : 'other'
  return `err:${o.kind as ErrKind}:${route}`
}

const noContent = (deps: ErrDeps) => withHeaders(new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } }), deps, API_CSP)

export async function handleErr(req: Request, deps: ErrDeps): Promise<Response> {
  if (req.method !== 'POST') return json(deps, 405, { error: 'method not allowed' })
  const origin = req.headers.get('Origin')
  if (origin && origin !== new URL(req.url).origin) return json(deps, 403, { error: 'cross-origin request' })
  const text = await readBody(req, ERR_MAX_BODY_BYTES)
  if (text === null) return json(deps, 413, { error: 'body too large' })
  let input: unknown
  try {
    input = JSON.parse(text)
  } catch {
    return json(deps, 400, { error: 'body must be JSON' })
  }
  const name = errCounterName(input)
  if (!name) return json(deps, 400, { error: 'unknown kind' })
  const day = utcDay(deps.now())
  try {
    if ((await deps.counters.bump(day, ERR_TOTAL, deps.dailyCap)) > deps.dailyCap) return noContent(deps)
    await deps.counters.bump(day, name)
  } catch (err) {
    // A beacon must never turn into an error the page sees (e.g. before the 0002 migration is applied).
    console.error('err beacon: count failed', err)
  }
  return noContent(deps)
}

/** An in-memory counter store with the D1 semantics; used by the tests and nothing else. */
export function memoryCounters(): CounterStore & { counts: Map<string, number> } {
  const counts = new Map<string, number>()
  return {
    counts,
    async bump(day, name, cap = Number.MAX_SAFE_INTEGER) {
      const key = `${day} ${name}`
      const prior = counts.get(key) ?? 0
      if (prior > cap) return Number.MAX_SAFE_INTEGER
      const n = prior + 1
      counts.set(key, n)
      return n
    },
  }
}
