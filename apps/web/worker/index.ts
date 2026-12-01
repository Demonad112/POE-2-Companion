/**
 * The Worker in front of the static export. Cloudflare serves any matching file from ./out first and only runs this
 * when none matches (wrangler.jsonc), so it handles the share API, `/character/<id>` short links and 404s. The logic
 * lives in ./shares.ts; this file only adapts D1 and the asset binding to it.
 */
import headersFile from '../out/_headers'
import { handle, parseSecurityHeaders, purgeExpired, type ShareStore } from './shares'

interface Env {
  ASSETS: Fetcher
  DB: D1Database
  SHARE_DAILY_CAP?: string
}

// The `/*` block of the built _headers (CSP with this build's inline-script hashes included), so Worker responses carry
// the same security headers as static ones: Cloudflare does not apply _headers to responses a Worker generates.
const securityHeaders = parseSecurityHeaders(headersFile)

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

export default {
  fetch(request, env) {
    return handle(request, {
      store: d1Store(env.DB),
      assets: env.ASSETS,
      now: Date.now,
      dailyCap: Number(env.SHARE_DAILY_CAP ?? '5000') || 5000,
      securityHeaders,
    })
  },
  async scheduled(_controller, env) {
    await purgeExpired(d1Store(env.DB), Date.now())
  },
} satisfies ExportedHandler<Env>
