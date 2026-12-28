/**
 * `GET /api/pob-link?site=<site>&id=<id>`: the PoB code behind a build-site link (Tier 1, docs/runbooks/cloudflare.md §2).
 *
 * pobb.in, Maxroll, poe2db, Pastebin and Rentry send no CORS headers, so the page cannot read them; this route reads
 * them server-side on the site's own origin. The client contract is `fetchSiteCode` in src/components/ImportBar.tsx:
 * 200 `{ code }`, 404 `{ error }` with a user-facing message, 429/503 with `Retry-After` when upstream is busy.
 *
 * No SSRF: `site` must be a key of the fixed table below and `id` must match BUILD_SITE_ID and that site's id shape
 * (BUILD_SITE_IDS, packages/core) before any URL is built, and the upstream URL is that site's fixed template plus the
 * id. Redirects are followed only on the same host, at most twice.
 *
 * Cache (optional KV binding `CACHE`): a code behind an id never changes, so hits skip upstream; "no build" answers are
 * kept briefly; busy and failed answers never are. Only upstream fetches count towards the daily cap.
 *
 * Pure and injected like shares.ts, so the vitest suite runs the same code as the Worker.
 */
import type { CounterStore } from './errBeacon'
import { canonicalCode, json, utcDay, type Deps as ShareDeps } from './shares'

/** Download URLs from PoB2's `Modules/BuildSiteTools.lua` (`downloadURL`). poe.ninja is left out: it is challenged. */
export const POB_LINK_SITES = {
  pobbin: (id: string) => `https://pobb.in/pob/${id}`,
  maxroll: (id: string) => `https://maxroll.gg/poe2/api/pob/${id}`,
  poe2db: (id: string) => `https://poe2db.tw/pob/${id}/raw`,
  pastebin: (id: string) => `https://pastebin.com/raw/${id}`,
  rentry: (id: string) => `https://rentry.co/paste/${id}/raw`,
} as const satisfies Record<string, (id: string) => string>
export type PobLinkSite = keyof typeof POB_LINK_SITES

/** Same as `BUILD_SITE_ID` in packages/core/src/pob/export.ts: no `.`, `/` or `%`, so an id cannot leave its template. */
export const POB_LINK_ID = /^[A-Za-z0-9_-]{1,40}$/

/** Each site's id shape, inside POB_LINK_ID; same as `BUILD_SITE_IDS` in packages/core (a web test checks it). */
export const POB_LINK_IDS: Readonly<Record<PobLinkSite, RegExp>> = {
  pobbin: /^[A-Za-z0-9_-]{6,20}$/,
  maxroll: /^[A-Za-z0-9]{4,16}$/,
  poe2db: /^[A-Za-z0-9]{4,16}$/,
  pastebin: /^[A-Za-z0-9]{8}$/,
  rentry: /^[A-Za-z0-9_-]{2,40}$/,
}

export const POB_LINK_MAX_BYTES = 2 * 1024 * 1024
export const POB_LINK_TIMEOUT_MS = 8000
export const POB_LINK_HIT_TTL_S = 30 * 24 * 60 * 60
export const POB_LINK_MISS_TTL_S = 10 * 60
export const POB_LINK_COUNTER = 'pob-link:fetch'
const MAX_REDIRECTS = 2
const MAX_RETRY_AFTER_S = 60
const USER_AGENT = 'poe2-companion-pob-link/1 (+https://poe2-companion.demonad.workers.dev)'

/** The subset of Workers KV this uses, so tests can pass a map. */
export interface PobLinkCache {
  get(key: string): Promise<string | null>
  put(key: string, value: string, opts: { expirationTtl: number }): Promise<void>
}

export interface PobLinkDeps extends Pick<ShareDeps, 'securityHeaders'> {
  /** Null when the KV namespace is not bound yet: every request then goes upstream (and counts). */
  cache: PobLinkCache | null
  counters: CounterStore
  fetch: (url: string, init: RequestInit) => Promise<Response>
  now: () => number
  /** Upstream fetches per UTC day; cache hits are free. */
  dailyCap: number
  /** `ctx.waitUntil`, so cache writes finish after the response. */
  waitUntil: (p: Promise<unknown>) => void
}

const LABEL: Record<PobLinkSite, string> = {
  pobbin: 'pobb.in',
  maxroll: 'Maxroll',
  poe2db: 'poe2db.tw',
  pastebin: 'Pastebin',
  rentry: 'Rentry',
}

/** What an id resolved to, as cached: a code, or `-` for "no build there". */
type Cached = { code: string } | { missing: true }
const encodeCached = (c: Cached) => ('code' in c ? c.code : '-')
const decodeCached = (s: string): Cached => (s === '-' ? { missing: true } : { code: s })

export const cacheKey = (site: PobLinkSite, id: string) => `pob-link:v1:${site}:${id}`

/** The code in an upstream body: the raw text, or a string field of a JSON object (Maxroll may wrap it). */
export function codeFromBody(text: string): string | null {
  const t = text.trim()
  if (t.startsWith('{')) {
    try {
      const o = JSON.parse(t) as Record<string, unknown>
      for (const v of Object.values(o)) {
        if (typeof v !== 'string') continue
        const c = canonicalCode(v)
        if (typeof c === 'string') return c
      }
    } catch {
      return null
    }
    return null
  }
  const c = canonicalCode(t)
  return typeof c === 'string' ? c : null
}

async function readCapped(res: Response): Promise<string | null> {
  if (Number(res.headers.get('Content-Length') ?? '0') > POB_LINK_MAX_BYTES) return null
  if (!res.body) return ''
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > POB_LINK_MAX_BYTES) {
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

type Upstream = { kind: 'code'; code: string } | { kind: 'missing' } | { kind: 'busy'; retryAfter: number } | { kind: 'failed'; status: number }

async function fetchUpstream(url: string, deps: PobLinkDeps): Promise<Upstream> {
  const host = new URL(url).host
  let target = url
  for (let hop = 0; ; hop++) {
    let res: Response
    try {
      res = await deps.fetch(target, {
        method: 'GET',
        redirect: 'manual',
        headers: { 'User-Agent': USER_AGENT, Accept: 'text/plain, application/json;q=0.9, */*;q=0.5' },
        signal: AbortSignal.timeout(POB_LINK_TIMEOUT_MS),
      })
    } catch {
      return { kind: 'busy', retryAfter: 10 }
    }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('Location')
      const next = loc ? new URL(loc, target) : null
      if (!next || hop >= MAX_REDIRECTS || next.host !== host || next.protocol !== 'https:') return { kind: 'failed', status: res.status }
      target = next.href
      continue
    }
    if (res.status === 404 || res.status === 410) return { kind: 'missing' }
    if (res.status === 429 || res.status === 503) {
      const header = Number(res.headers.get('Retry-After'))
      return { kind: 'busy', retryAfter: Math.min(MAX_RETRY_AFTER_S, header > 0 ? Math.ceil(header) : 10) }
    }
    if (!res.ok) return { kind: 'failed', status: res.status }
    let text: string | null
    try {
      text = await readCapped(res)
    } catch {
      // The timeout covers the body too, and an upstream can drop partway through it.
      return { kind: 'busy', retryAfter: 10 }
    }
    if (text === null) return { kind: 'failed', status: 413 }
    const code = codeFromBody(text)
    return code ? { kind: 'code', code } : { kind: 'missing' }
  }
}

const OK_CACHE = { 'Cache-Control': 'public, max-age=86400' }

/** What a request resolved to: a cache hit, the cap, or an upstream fetch and its result. */
export type PobLinkOutcome = 'hit' | 'hit-missing' | 'capped' | Upstream['kind']

/**
 * One structured line per request past validation, for Workers observability (filter `pobLink`). Carries the site and
 * outcome only: never the id, the code or anything about the client. `cache` is false when KV is not bound.
 */
function logOutcome(site: PobLinkSite, outcome: PobLinkOutcome, cache?: boolean) {
  console.log({ pobLink: outcome, site, ...(cache === undefined ? {} : { cache }) })
}

export async function handlePobLink(req: Request, deps: PobLinkDeps): Promise<Response> {
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(deps, 405, { error: 'method not allowed' })
  const q = new URL(req.url).searchParams
  const site = q.get('site') ?? ''
  const id = q.get('id') ?? ''
  if (!Object.hasOwn(POB_LINK_SITES, site)) return json(deps, 400, { error: 'That build site is not supported. Copy its PoB code and paste the code here.' })
  const s = site as PobLinkSite
  const label = LABEL[s]
  const copy = `Open the ${label} link, copy its PoB code, and paste the code here.`
  if (!POB_LINK_ID.test(id) || !POB_LINK_IDS[s].test(id)) return json(deps, 400, { error: `That ${label} link has no build id. ${copy}` })

  const key = cacheKey(s, id)
  const hit = deps.cache
    ? await deps.cache.get(key).catch((err: unknown) => {
        console.warn('pob-link: cache get failed', err)
        return null
      })
    : null
  if (hit !== null) {
    const c = decodeCached(hit)
    logOutcome(s, 'code' in c ? 'hit' : 'hit-missing')
    return 'code' in c ? json(deps, 200, { code: c.code }, OK_CACHE) : json(deps, 404, { error: `${label} has no build at that link. ${copy}` })
  }

  let count: number
  try {
    count = await deps.counters.bump(utcDay(deps.now()), POB_LINK_COUNTER, deps.dailyCap)
  } catch (err) {
    // Fail closed: without the counter (0002 migration not applied) there is no cap on upstream reads.
    console.error('pob-link: count failed', err)
    return json(deps, 503, { error: `${label} links can't be opened right now. ${copy}` }, { 'Retry-After': '60' })
  }
  if (count > deps.dailyCap) {
    logOutcome(s, 'capped')
    return json(deps, 429, { error: `Too many links opened today. ${copy}` }, { 'Retry-After': String(MAX_RETRY_AFTER_S) })
  }

  const up = await fetchUpstream(POB_LINK_SITES[s](id), deps)
  logOutcome(s, up.kind, deps.cache !== null)
  const remember = (c: Cached, ttl: number) => {
    if (!deps.cache) return
    deps.waitUntil(deps.cache.put(key, encodeCached(c), { expirationTtl: ttl }).catch((err: unknown) => console.warn('pob-link: cache put failed', err)))
  }
  switch (up.kind) {
    case 'code':
      remember({ code: up.code }, POB_LINK_HIT_TTL_S)
      return json(deps, 200, { code: up.code }, OK_CACHE)
    case 'missing':
      remember({ missing: true }, POB_LINK_MISS_TTL_S)
      return json(deps, 404, { error: `${label} has no build at that link. ${copy}` })
    case 'busy':
      return json(deps, 503, { error: `${label} is busy.` }, { 'Retry-After': String(up.retryAfter) })
    case 'failed':
      return json(deps, 502, { error: `${label} answered ${up.status}. ${copy}` })
  }
}
