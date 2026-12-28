/**
 * Short share links: `/character/<id>` → `/character/?s=<id>`, backed by a key–value store (D1 in production).
 *
 * Pure: no Workers globals beyond Request/Response/crypto.subtle, and every dependency is injected, so the Worker
 * (worker/index.ts) and the vitest suite (test/shares.test.ts) run the same code.
 *
 * Static assets never reach this: Cloudflare serves a matching asset first and only runs the Worker when none matches
 * (not_found_handling: "none" in wrangler.jsonc). So everything here is either an API call, a short link, or a 404.
 */

import { sanitizeSharePreview, sharePreviewText, type SharePreview } from '@poe2/core/share-preview'

export const MAX_BODY_BYTES = 64 * 1024
export const MAX_NF_CHARS = 4 * 1024
export const TTL_MS = 30 * 24 * 60 * 60 * 1000
export const ID_LENGTH = 11
export const ID_RE = /^[0-9A-Za-z]{11}$/

const BOXES = ['ninja', 'pob'] as const
const CONFIGS = ['ninja', 'own', 'none'] as const
export type Box = (typeof BOXES)[number]
export type Config = (typeof CONFIGS)[number]

/** What a share holds; the same fields as a `#pob=` link (apps/web/src/lib/pobLink.ts). */
export interface ShareBody {
  code: string
  box: Box
  config: Config
  /** `encodeNinjaFill` output (base64url JSON), or '' for none. */
  nf: string
}

/** `?1` day, `?2` cap. No row comes back once the count is past the cap. */
export const COUNT_CREATE_SQL =
  'INSERT INTO share_creates (day, n) VALUES (?1, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1 WHERE n <= ?2 RETURNING n'

export interface ShareStore {
  /** The stored body, or null if missing or expired at `now`. */
  get(id: string, now: number): Promise<string | null>
  /**
   * Inserts the row, or refreshes `expires_at` when the stored body is identical or the stored row has expired (then
   * the body is replaced). Returns false when a different, live body already holds the id (a hash collision).
   */
  put(id: string, body: string, now: number, expiresAt: number): Promise<boolean>
  /**
   * Stores (or replaces) the card preview of share `id` (F11) beside the shares, under the key `preview:<id>`: no
   * migration, no change to the share's own row, and a 11-character id can never collide with it. Expires with it.
   */
  putPreview(id: string, preview: string, now: number, expiresAt: number): Promise<void>
  /**
   * Adds one to today's create count and returns the new count. The count stops at `cap` + 1: from there nothing is
   * written and any number above `cap` comes back, so refused requests don't spend D1 writes.
   */
  countCreate(day: string, cap: number): Promise<number>
  /** Deletes expired shares and create counts from before `oldestDay`. */
  purge(now: number, oldestDay: string): Promise<void>
}

export interface Deps {
  store: ShareStore
  assets: { fetch(req: Request | URL | string): Promise<Response> }
  now: () => number
  dailyCap: number
  /** Header lines from the `/*` block of `_headers`: the security set every Worker response carries. */
  securityHeaders: Record<string, string>
  /**
   * Sets the title, description and URL tags of an HTML page (HTMLRewriter in production, which escapes every value).
   * Absent: link-preview crawlers get the plain redirect, i.e. the generic card.
   */
  rewriteTags?: (page: Response, tags: PreviewTags) => Response
}

/** The values written into a page's `<title>`, `description`, `og:*` and `twitter:*` tags. Raw text: the rewriter escapes. */
export interface PreviewTags {
  title: string
  description: string
  url: string
}

/** Link-preview fetchers that read `og:*` tags and do not run scripts. Browsers keep the redirect. */
const CRAWLER_RE = /Discordbot|redditbot|Twitterbot|Slackbot|TelegramBot|facebookexternalhit|WhatsApp|LinkedInBot|Mastodon|Bluesky|Embedly/i

const PREVIEW_KEY = (id: string) => `preview:${id}`

export const API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"

/** The `/*` block of a `_headers` file as name → value. Only that block applies to every path. */
export function parseSecurityHeaders(text: string): Record<string, string> {
  const out: Record<string, string> = {}
  let inBlock = false
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue
    if (!/^\s/.test(line)) {
      inBlock = line.trim() === '/*'
      continue
    }
    if (!inBlock) continue
    const i = line.indexOf(':')
    if (i > 0) out[line.slice(0, i).trim()] = line.slice(i + 1).trim()
  }
  return out
}

// ---------- validation ----------

const B64URL_RE = /^[A-Za-z0-9_-]+$/
const CODE_RE = /^[A-Za-z0-9_-]+={0,2}$/

function b64urlBytes(s: string, max: number): Uint8Array | null {
  try {
    const bin = atob(s.slice(0, max).replace(/-/g, '+').replace(/_/g, '/'))
    return Uint8Array.from(bin, (c) => c.charCodeAt(0))
  } catch {
    return null
  }
}

/**
 * A pasted or fetched PoB code with whitespace and edge `?` removed, or why it is not one. Same acceptance as
 * `looksLikePobCode` (packages/core/src/pob/analyze.ts), so a code the site imports is shareable, plus the zlib header.
 */
export function canonicalCode(raw: string): string | { error: string } {
  const code = raw.replace(/\s+/g, '').replace(/^\?+|\?+$/g, '')
  if (code.length <= 100 || !CODE_RE.test(code)) return { error: 'code is not a base64url Path of Building code' }
  // A PoB code is zlib-deflated XML: the first byte is the zlib header 0x78.
  const head = b64urlBytes(code, 8)
  if (!head || head[0] !== 0x78) return { error: 'code is not a Path of Building code' }
  return code
}

/**
 * The canonical body for a create request, or an error string. Mirrors `pobLinkFromHash`: whitespace is stripped from
 * the code, box is `pob` only when exactly `pob`, and the config toggle only exists for the PoB2 box.
 */
export function validateCreate(input: unknown): ShareBody | string {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return 'body must be a JSON object'
  const o = input as Record<string, unknown>
  if (typeof o.code !== 'string') return 'code is required'
  const code = canonicalCode(o.code)
  if (typeof code !== 'string') return code.error
  if (o.box !== undefined && !BOXES.includes(o.box as Box)) return 'box must be ninja or pob'
  if (o.config !== undefined && !CONFIGS.includes(o.config as Config)) return 'config must be ninja, own or none'
  const box: Box = o.box === 'pob' ? 'pob' : 'ninja'
  const config: Config = box === 'pob' ? ((o.config as Config | undefined) ?? 'ninja') : 'ninja'
  let nf = ''
  if (o.nf !== undefined && o.nf !== null && o.nf !== '') {
    if (typeof o.nf !== 'string' || o.nf.length > MAX_NF_CHARS || !B64URL_RE.test(o.nf)) return 'nf must be base64url, at most 4 KB'
    const bytes = b64urlBytes(o.nf, MAX_NF_CHARS)
    let parsed: unknown = null
    try {
      parsed = bytes ? JSON.parse(new TextDecoder().decode(bytes)) : null
    } catch {
      parsed = null
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return 'nf must encode a JSON object'
    nf = o.nf
  }
  return { code, box, config, nf }
}

// ---------- id ----------

const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

/** 11 base62 characters (~65 bits) of sha256 over the canonical body: the same build always gets the same id. */
export async function canonicalId(body: ShareBody): Promise<string> {
  const data = new TextEncoder().encode(JSON.stringify([body.code, body.box, body.config, body.nf]))
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data))
  let n = 0n
  for (const b of digest) n = (n << 8n) | BigInt(b)
  let out = ''
  while (out.length < ID_LENGTH) {
    out += BASE62[Number(n % 62n)]
    n /= 62n
  }
  return out
}

export const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10)

// ---------- responses ----------

export function withHeaders(res: Response, deps: Pick<Deps, 'securityHeaders'>, csp?: string): Response {
  const out = new Response(res.body, res)
  for (const [k, v] of Object.entries(deps.securityHeaders)) out.headers.set(k, v)
  if (csp) out.headers.set('Content-Security-Policy', csp)
  return out
}

/** A JSON API answer with the security headers and the API CSP. `headers` override the defaults (no-store). */
export function json(deps: Pick<Deps, 'securityHeaders'>, status: number, data: unknown, headers: Record<string, string> = {}): Response {
  return withHeaders(
    new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
    }),
    deps,
    API_CSP,
  )
}

async function notFound(req: Request, deps: Deps): Promise<Response> {
  // `/404` rather than `/404.html`: html_handling auto-trailing-slash answers `/404.html` with a 307 to `/404`.
  let page = await deps.assets.fetch(new URL('/404', req.url))
  const loc = page.headers.get('Location')
  if (page.status >= 300 && page.status < 400 && loc) page = await deps.assets.fetch(new URL(loc, req.url))
  const res = new Response(req.method === 'HEAD' ? null : page.body, {
    status: 404,
    headers: { 'Content-Type': page.headers.get('Content-Type') ?? 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' },
  })
  return withHeaders(res, deps)
}

/** The body as text, or null when it is larger than `max` bytes (checked as it streams, not only by Content-Length). */
export async function readBody(req: Request, max: number = MAX_BODY_BYTES): Promise<string | null> {
  const declared = Number(req.headers.get('Content-Length') ?? '0')
  if (declared > max) return null
  if (!req.body) return ''
  const reader = req.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > max) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  const all = new Uint8Array(size)
  let at = 0
  for (const c of chunks) {
    all.set(c, at)
    at += c.byteLength
  }
  return new TextDecoder().decode(all)
}

async function create(req: Request, deps: Deps): Promise<Response> {
  const origin = req.headers.get('Origin')
  if (origin && origin !== new URL(req.url).origin) return json(deps, 403, { error: 'cross-origin request' })
  const text = await readBody(req)
  if (text === null) return json(deps, 413, { error: 'body too large' })
  let input: unknown
  try {
    input = JSON.parse(text)
  } catch {
    return json(deps, 400, { error: 'body must be JSON' })
  }
  const body = validateCreate(input)
  if (typeof body === 'string') return json(deps, 400, { error: body })
  const now = deps.now()
  if ((await deps.store.countCreate(utcDay(now), deps.dailyCap)) > deps.dailyCap) return json(deps, 429, { error: 'daily share limit reached' })
  const id = await canonicalId(body)
  const ok = await deps.store.put(id, JSON.stringify(body), now, now + TTL_MS)
  if (!ok) return json(deps, 409, { error: 'id collision' })
  // The preview is not part of the body (and so not of the id): the same build shared twice keeps one id. It is
  // optional, re-validated here (never trust the client), and only five short fields are ever stored.
  const preview = sanitizeSharePreview((input as Record<string, unknown>).preview)
  if (sharePreviewText(preview)) await deps.store.putPreview(id, JSON.stringify(preview), now, now + TTL_MS)
  return json(deps, 201, { id })
}

async function read(id: string, deps: Deps): Promise<Response> {
  if (!ID_RE.test(id)) return json(deps, 400, { error: 'bad id' })
  const body = await deps.store.get(id, deps.now())
  if (!body) return json(deps, 404, { error: 'not found' })
  return json(deps, 200, JSON.parse(body))
}

/** The `/character/` page with this share's preview in its tags, or null (no crawler, no rewriter, no preview). */
async function previewCard(req: Request, id: string, deps: Deps): Promise<Response | null> {
  if (!deps.rewriteTags || !CRAWLER_RE.test(req.headers.get('User-Agent') ?? '')) return null
  const now = deps.now()
  const [share, raw] = await Promise.all([deps.store.get(id, now), deps.store.get(PREVIEW_KEY(id), now)])
  if (!share || !raw) return null
  let preview: SharePreview
  try {
    preview = sanitizeSharePreview(JSON.parse(raw))
  } catch {
    return null
  }
  const tags = sharePreviewText(preview)
  if (!tags) return null
  let page = await deps.assets.fetch(new URL('/character/', req.url))
  const loc = page.headers.get('Location')
  if (page.status >= 300 && page.status < 400 && loc) page = await deps.assets.fetch(new URL(loc, req.url))
  if (!page.ok) return null
  const res = new Response(req.method === 'HEAD' ? null : page.body, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', Vary: 'User-Agent' },
  })
  return withHeaders(deps.rewriteTags(res, { ...tags, url: `${new URL(req.url).origin}/character/${id}` }), deps)
}

/** A database error as a 503 the client can read, instead of an uncaught exception (Cloudflare's HTML error page). */
function storeDown(err: unknown, deps: Deps): Response {
  console.error('shares: request failed', err)
  return json(deps, 503, { error: 'shares are unavailable right now' }, { 'Retry-After': '60' })
}

const SHORT_RE = /^\/character\/([^/]+)\/?$/

export async function handle(req: Request, deps: Deps): Promise<Response> {
  const url = new URL(req.url)
  const path = url.pathname
  if (path === '/api/shares' || path === '/api/shares/') {
    if (req.method === 'POST') return create(req, deps).catch((err: unknown) => storeDown(err, deps))
    return json(deps, 405, { error: 'method not allowed' })
  }
  if (path.startsWith('/api/shares/')) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(deps, 405, { error: 'method not allowed' })
    return read(path.slice('/api/shares/'.length).replace(/\/$/, ''), deps).catch((err: unknown) => storeDown(err, deps))
  }
  if (path.startsWith('/api/')) return json(deps, 404, { error: 'not found' })
  const short = SHORT_RE.exec(path)
  if (short && ID_RE.test(short[1]!) && (req.method === 'GET' || req.method === 'HEAD')) {
    const card = await previewCard(req, short[1]!, deps).catch((err: unknown) => {
      console.error('shares: preview card failed', err)
      return null
    })
    if (card) return card
    return withHeaders(
      new Response(null, { status: 302, headers: { Location: `/character/?s=${short[1]}`, 'Cache-Control': 'no-store', Vary: 'User-Agent' } }),
      deps,
      API_CSP,
    )
  }
  return notFound(req, deps)
}

/** The daily cron: expired shares, and create counts older than a week. */
export async function purgeExpired(store: ShareStore, now: number): Promise<void> {
  await store.purge(now, utcDay(now - 7 * 24 * 60 * 60 * 1000))
}

/** An in-memory store with the same semantics as the D1 one; used by the tests and nothing else. */
export function memoryStore(): ShareStore & { rows: Map<string, { body: string; createdAt: number; expiresAt: number }>; counts: Map<string, number> } {
  const rows = new Map<string, { body: string; createdAt: number; expiresAt: number }>()
  const counts = new Map<string, number>()
  return {
    rows,
    counts,
    async get(id, now) {
      const r = rows.get(id)
      return r && r.expiresAt > now ? r.body : null
    },
    async put(id, body, now, expiresAt) {
      const r = rows.get(id)
      if (r && r.body !== body && r.expiresAt > now) return false
      rows.set(id, { body, createdAt: r && r.body === body ? r.createdAt : now, expiresAt })
      return true
    },
    async putPreview(id, preview, now, expiresAt) {
      rows.set(PREVIEW_KEY(id), { body: preview, createdAt: now, expiresAt })
    },
    async countCreate(day, cap) {
      const prior = counts.get(day) ?? 0
      if (prior > cap) return Number.MAX_SAFE_INTEGER
      const n = prior + 1
      counts.set(day, n)
      return n
    },
    async purge(now, oldestDay) {
      for (const [id, r] of rows) if (r.expiresAt <= now) rows.delete(id)
      for (const day of counts.keys()) if (day < oldestDay) counts.delete(day)
    },
  }
}
