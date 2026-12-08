/**
 * Per-client burst limits for the API routes that write to D1 or fetch upstream (LAUNCH-RL). The daily caps
 * (SHARE_DAILY_CAP etc.) are global, so without this one client could spend a whole day's cap for everyone.
 * Backed by Workers Rate Limiting bindings (wrangler.jsonc `ratelimits`); the bindings are optional, so tests and a
 * config without them simply skip the check. Counts are per Cloudflare location and approximate by design.
 */
import { json, type Deps as ShareDeps } from './shares'

/** The subset of the Workers `RateLimit` binding this uses. */
export interface Limiter {
  limit(opts: { key: string }): Promise<{ success: boolean }>
}

export type LimitedRoute = 'share-create' | 'err' | 'pob-link'

/** Which limiter a request counts against, or null for requests that are never limited (reads, redirects, 404s). */
export function limitedRoute(method: string, path: string): LimitedRoute | null {
  if (path === '/api/shares' && method === 'POST') return 'share-create'
  if (path === '/api/err' && method === 'POST') return 'err'
  if (path === '/api/pob-link') return 'pob-link'
  return null
}

/** Period of every `ratelimits` binding in wrangler.jsonc, in seconds; sent as Retry-After. */
export const LIMIT_PERIOD_S = 60

/**
 * A 429 when `ip` is over the route's limit, else null. A missing IP (local dev) or a limiter error lets the request
 * through: the global daily caps still apply, and a limiter outage must not take the API down.
 */
export async function checkLimit(
  limiter: Limiter | undefined,
  route: LimitedRoute,
  ip: string | null,
  deps: Pick<ShareDeps, 'securityHeaders'>,
): Promise<Response | null> {
  if (!limiter || !ip) return null
  try {
    const { success } = await limiter.limit({ key: `${route}:${ip}` })
    if (success) return null
  } catch (err) {
    console.error('rate limit check failed', err)
    return null
  }
  return json(deps, 429, { error: 'Too many requests. Try again in a minute.' }, { 'Retry-After': String(LIMIT_PERIOD_S) })
}
