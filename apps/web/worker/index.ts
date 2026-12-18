/**
 * The Worker in front of the static export. Cloudflare serves any matching file from ./out first and only runs this
 * when none matches (wrangler.jsonc), so it handles the share API, the error beacon, the build-site link proxy,
 * `/character/<id>` short links and 404s. The logic lives in ./shares.ts, ./errBeacon.ts and ./pobLink.ts; this file
 * only adapts D1, KV and the asset binding to them.
 */
import headersFile from '../out/_headers'
import { handleErr, type CounterStore } from './errBeacon'
import { handlePobLink, type PobLinkCache } from './pobLink'
import { checkLimit, limitedRoute, type LimitedRoute, type Limiter } from './rateLimit'
import { rewriteTags } from './previewTags'
import { handle, parseSecurityHeaders, purgeExpired, utcDay, type ShareStore } from './shares'

interface Env {
  ASSETS: Fetcher
  DB: D1Database
  /** Optional until the namespace is created and pinned in wrangler.jsonc: the proxy then reads upstream every time. */
  CACHE?: KVNamespace
  SHARE_DAILY_CAP?: string
  ERR_DAILY_CAP?: string
  POB_LINK_DAILY_CAP?: string
  /** Per-client burst limits (wrangler.jsonc `ratelimits`). Optional: without them only the daily caps apply. */
  SHARE_LIMIT?: Limiter
  ERR_LIMIT?: Limiter
  LINK_LIMIT?: Limiter
}

const limiterFor = (env: Env, route: LimitedRoute): Limiter | undefined =>
  route === 'share-create' ? env.SHARE_LIMIT : route === 'err' ? env.ERR_LIMIT : env.LINK_LIMIT

/** How long `daily_counts` rows (error counts, proxy fetch counts) are kept. */
const COUNTS_KEEP_DAYS = 30

// The `/*` block of the built _headers, so Worker responses carry the same security headers as static ones: Cloudflare
// does not apply _headers to responses a Worker generates.
const securityHeaders = parseSecurityHeaders(headersFile)

const cap = (raw: string | undefined, fallback: number) => Number(raw ?? fallback) || fallback

function d1Store(db: D1Database): ShareStore {
  return {
    async get(id, now) {
      const row = await db.prepare('SELECT body FROM shares WHERE id = ?1 AND expires_at > ?2').bind(id, now).first<{ body: string }>()
      return row?.body ?? null
    },
    async put(id, body, now, expiresAt) {
      const r = await db
        .prepare(
          `INSERT INTO shares (id, body, created_at, expires_at) VALUES (?1, ?2, ?3, ?4)
           ON CONFLICT(id) DO UPDATE SET body = excluded.body, expires_at = excluded.expires_at,
             created_at = CASE WHEN shares.body = excluded.body THEN shares.created_at ELSE excluded.created_at END
           WHERE shares.body = excluded.body OR shares.expires_at <= ?3`,
        )
        .bind(id, body, now, expiresAt)
        .run()
      return r.meta.changes > 0
    },
    async putPreview(id, preview, now, expiresAt) {
      await db
        .prepare(
          `INSERT INTO shares (id, body, created_at, expires_at) VALUES (?1, ?2, ?3, ?4)
           ON CONFLICT(id) DO UPDATE SET body = excluded.body, expires_at = excluded.expires_at`,
        )
        .bind(`preview:${id}`, preview, now, expiresAt)
        .run()
    },
    async countCreate(day) {
      const row = await db
        .prepare('INSERT INTO share_creates (day, n) VALUES (?1, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1 RETURNING n')
        .bind(day)
        .first<{ n: number }>()
      return row?.n ?? Number.MAX_SAFE_INTEGER
    },
    async purge(now, oldestDay) {
      await db.batch([
        db.prepare('DELETE FROM shares WHERE expires_at <= ?1').bind(now),
        db.prepare('DELETE FROM share_creates WHERE day < ?1').bind(oldestDay),
      ])
    },
  }
}

function d1Counters(db: D1Database): CounterStore {
  return {
    async bump(day, name) {
      const row = await db
        .prepare('INSERT INTO daily_counts (day, name, n) VALUES (?1, ?2, 1) ON CONFLICT(day, name) DO UPDATE SET n = n + 1 RETURNING n')
        .bind(day, name)
        .first<{ n: number }>()
      return row?.n ?? Number.MAX_SAFE_INTEGER
    },
  }
}

function kvCache(kv: KVNamespace | undefined): PobLinkCache | null {
  return kv ? { get: (k) => kv.get(k), put: (k, v, o) => kv.put(k, v, o) } : null
}

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname.replace(/\/$/, '')
    const route = limitedRoute(request.method, path)
    if (route) {
      const limited = await checkLimit(limiterFor(env, route), route, request.headers.get('CF-Connecting-IP'), { securityHeaders })
      if (limited) return limited
    }
    if (path === '/api/err') {
      return handleErr(request, { counters: d1Counters(env.DB), now: Date.now, dailyCap: cap(env.ERR_DAILY_CAP, 10000), securityHeaders })
    }
    if (path === '/api/pob-link') {
      return handlePobLink(request, {
        cache: kvCache(env.CACHE),
        counters: d1Counters(env.DB),
        fetch: (url, init) => fetch(url, init),
        now: Date.now,
        dailyCap: cap(env.POB_LINK_DAILY_CAP, 5000),
        waitUntil: (p) => ctx.waitUntil(p),
        securityHeaders,
      })
    }
    return handle(request, {
      store: d1Store(env.DB),
      assets: env.ASSETS,
      now: Date.now,
      dailyCap: cap(env.SHARE_DAILY_CAP, 5000),
      securityHeaders,
      rewriteTags,
    })
  },
  async scheduled(_controller, env) {
    const now = Date.now()
    await purgeExpired(d1Store(env.DB), now)
    // Before 0002 is applied the table is missing; that must not stop the share purge above.
    await env.DB.prepare('DELETE FROM daily_counts WHERE day < ?1')
      .bind(utcDay(now - COUNTS_KEEP_DAYS * 24 * 60 * 60 * 1000))
      .run()
      .catch((err: unknown) => console.error('purge daily_counts failed', err))
  },
} satisfies ExportedHandler<Env>
