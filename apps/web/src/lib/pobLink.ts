import { looksLikePobCode, type OutlineBox, type OutlineConfigMode, type OutlineNinjaFill } from '@poe2/core'
import { importUrl } from './recentCharacters'
import { NINJA_IMPORT_BLOCKED } from './proxy'

/**
 * A link that opens a character from its Path of Building code: `/character#pob=<code>`. The code rides in the URL
 * fragment, which the browser never sends to a server, so the static site needs no lookup and the code is not logged
 * anywhere (a query string would be, and a 12 KB+ code can exceed a host's URL limit). The page reads it once, imports
 * it like a pasted code, then clears it so the hash goes back to naming the open tab.
 *
 * A code pasted into the PoB2 box adds `&box=pob&config=<mode>`, so the link re-opens with the same config toggle.
 * A link without them (the poe.ninja box, or one made before they existed) opens with poe.ninja's baseline.
 *
 * A poe.ninja hand-off adds `&nf=<base64url JSON>`: poe.ninja's values for the rows the code cannot carry
 * (`OutlineNinjaFill`). They only fill rows the code leaves empty, so a link cannot override a code number.
 */
export const POB_HASH_PREFIX = 'pob='

export interface PobLink {
  code: string
  box: OutlineBox
  config: OutlineConfigMode
  ninja?: OutlineNinjaFill
}

const CONFIG_MODES: readonly OutlineConfigMode[] = ['ninja', 'own', 'none']

/** The code, box and config toggle in a `#pob=` hash, or null for a tab hash, an empty link or text that is not a code. */
export function pobLinkFromHash(hash: string): PobLink | null {
  const raw = hash.replace(/^#/, '')
  if (!raw.startsWith(POB_HASH_PREFIX)) return null
  const [first, ...rest] = raw.slice(POB_HASH_PREFIX.length).split('&')
  let code = first ?? ''
  try {
    code = decodeURIComponent(code)
  } catch {
    // A base64url code has no '%'; keep it as written.
  }
  code = code.replace(/\s+/g, '')
  if (!looksLikePobCode(code)) return null
  const params = new URLSearchParams(rest.join('&'))
  const box: OutlineBox = params.get('box') === 'pob' ? 'pob' : 'ninja'
  const asked = params.get('config') as OutlineConfigMode | null
  const config: OutlineConfigMode = box === 'pob' && asked && CONFIG_MODES.includes(asked) ? asked : 'ninja'
  const ninja = decodeNinjaFill(params.get('nf'))
  return ninja ? { code, box, config, ninja } : { code, box, config }
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const str = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 200

/** Base64url JSON of the fill, or '' when it holds nothing. */
export function encodeNinjaFill(fill: OutlineNinjaFill | undefined): string {
  if (!fill || Object.keys(fill).length === 0) return ''
  const bytes = new TextEncoder().encode(JSON.stringify(fill))
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** The fill in an `nf` param, keeping only fields of the expected type; null when absent or unreadable. */
export function decodeNinjaFill(raw: string | null): OutlineNinjaFill | null {
  if (!raw) return null
  let parsed: unknown
  try {
    const bin = atob(raw.replace(/-/g, '+').replace(/_/g, '/'))
    parsed = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))))
  } catch {
    return null
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
  const p = parsed as Record<string, unknown>
  const out: OutlineNinjaFill = {}
  for (const k of ['ward', 'esRecharge', 'esRechargeDelay', 'itemRarity', 'deflectEffect'] as const) if (num(p[k])) out[k] = p[k]
  for (const k of ['account', 'league', 'lastFetched', 'name'] as const) if (str(p[k])) out[k] = p[k]
  if (p.maxResist && typeof p.maxResist === 'object') {
    const m = p.maxResist as Record<string, unknown>
    const mr: NonNullable<OutlineNinjaFill['maxResist']> = {}
    for (const k of ['fire', 'cold', 'lightning', 'chaos'] as const) if (num(m[k])) mr[k] = m[k]
    if (Object.keys(mr).length) out.maxResist = mr
  }
  if (Array.isArray(p.skills)) {
    const skills = p.skills.filter((s): s is NonNullable<OutlineNinjaFill['skills']>[number] => !!s && typeof s === 'object' && str((s as { name?: unknown }).name))
    if (skills.length) out.skills = skills
  }
  return Object.keys(out).length ? out : null
}

/** The PoB code in a `#pob=` hash, or null for a tab hash, an empty link or text that is not a code. */
export function pobCodeFromHash(hash: string): string | null {
  return pobLinkFromHash(hash)?.code ?? null
}

/** The link that opens `code` on the page at `href` (its own hash is replaced), with the PoB2 box's toggle when given. */
export function pobShareUrl(
  href: string,
  code: string,
  opts: { box?: OutlineBox; config?: OutlineConfigMode; ninja?: OutlineNinjaFill | undefined } = {},
): string {
  const url = new URL(href)
  url.hash = ''
  const nf = encodeNinjaFill(opts.ninja)
  const extra = (opts.box === 'pob' ? `&box=pob&config=${opts.config ?? 'ninja'}` : '') + (nf ? `&nf=${nf}` : '')
  return `${url.toString().replace(/#$/, '')}#${POB_HASH_PREFIX}${code.replace(/\s+/g, '')}${extra}`
}

/**
 * The link that re-opens a character. A code (pasted, or carried by a poe.ninja hand-off) gives `#pob=`, which needs
 * no lookup; `?import=<poe.ninja URL>` only when there is no code and poe.ninja imports work (they are blocked now, so
 * such a link would open on an empty page).
 */
export function characterShareLink(
  href: string,
  src: { url: string | null; code?: string | null; box?: OutlineBox | undefined; config?: OutlineConfigMode | undefined; ninja?: OutlineNinjaFill | undefined },
): string | null {
  if (src.code) return pobShareUrl(href, src.code, { box: src.box, config: src.config, ninja: src.ninja })
  if (src.url && !NINJA_IMPORT_BLOCKED) return importUrl(src.url, new URL(href).origin)
  return null
}

/**
 * Short links (`/character/<id>`), served by the Worker in worker/shares.ts. `NEXT_PUBLIC_SHARE_API_BASE` turns them
 * on at build time: empty (the default, and the GitHub Actions build) means off, `/` means this site's own origin, an
 * https URL means that origin. Off, or whenever the API fails, the site uses the `#pob=` link above, which needs no
 * server — so a short link is only ever an extra, never the only way to share.
 */
export const SHARE_API_BASE = (process.env.NEXT_PUBLIC_SHARE_API_BASE || '').trim()

const SHARE_ID_RE = /^[0-9A-Za-z]{11}$/

/** The API root for `base` as seen from `href`, or null when short links are off or the base is unusable. */
export function shareApiRoot(href: string, base: string = SHARE_API_BASE): URL | null {
  if (!base) return null
  try {
    const root = new URL(base.endsWith('/') ? base : `${base}/`, href)
    return root.protocol === 'https:' || root.hostname === 'localhost' || root.hostname === '127.0.0.1' ? root : null
  } catch {
    return null
  }
}

interface ShareFetchOpts {
  base?: string
  fetchImpl?: typeof fetch
  /** Give up after this long; the caller then uses the long link. */
  timeoutMs?: number
}

async function fetchJson(url: URL, init: RequestInit, { fetchImpl = fetch, timeoutMs = 5000 }: ShareFetchOpts): Promise<unknown> {
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null
  try {
    const res = await fetchImpl(url, { ...init, signal: ctrl?.signal, credentials: 'omit' })
    // A static host without the Worker answers an unknown path with the HTML 404 page (or even a 200): not JSON, not ours.
    if (!res.ok || !(res.headers.get('Content-Type') ?? '').includes('application/json')) return null
    return await res.json()
  } catch {
    return null
  } finally {
    if (timer) clearTimeout(timer)
  }
}

/**
 * Stores the build and returns its short link (`<origin>/character/<id>`), or null — for any non-2xx, network error,
 * timeout or non-JSON answer — so the caller falls back to the long `#pob=` link.
 */
export async function createShortLink(
  href: string,
  src: { code: string; box?: OutlineBox | undefined; config?: OutlineConfigMode | undefined; ninja?: OutlineNinjaFill | undefined },
  opts: ShareFetchOpts = {},
): Promise<string | null> {
  const root = shareApiRoot(href, opts.base)
  if (!root) return null
  const box: OutlineBox = src.box === 'pob' ? 'pob' : 'ninja'
  const body = { code: src.code.replace(/\s+/g, ''), box, config: box === 'pob' ? (src.config ?? 'ninja') : 'ninja', nf: encodeNinjaFill(src.ninja) }
  const data = await fetchJson(new URL('api/shares', root), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, opts)
  const id = data && typeof data === 'object' ? (data as { id?: unknown }).id : null
  if (typeof id !== 'string' || !SHARE_ID_RE.test(id)) return null
  return `${root.origin}/character/${id}`
}

/** The `?s=<id>` in a character page URL's query, or null. */
export function shareIdFromSearch(search: string): string | null {
  const id = new URLSearchParams(search).get('s')
  return id && SHARE_ID_RE.test(id) ? id : null
}

/** The build a short link holds, checked like a `#pob=` link; null when missing, expired, malformed or unreachable. */
export async function fetchShare(href: string, id: string, opts: ShareFetchOpts = {}): Promise<PobLink | null> {
  const root = shareApiRoot(href, opts.base)
  if (!root || !SHARE_ID_RE.test(id)) return null
  const data = await fetchJson(new URL(`api/shares/${id}`, root), { method: 'GET' }, opts)
  if (!data || typeof data !== 'object') return null
  const d = data as Record<string, unknown>
  if (typeof d.code !== 'string') return null
  const str = (v: unknown) => (typeof v === 'string' && /^[A-Za-z0-9_-]*$/.test(v) ? v : '')
  // Through the same parser as a pasted link, so a stored body can never carry more than a long link could.
  return pobLinkFromHash(`#${POB_HASH_PREFIX}${encodeURIComponent(d.code)}&box=${str(d.box)}&config=${str(d.config)}${str(d.nf) ? `&nf=${str(d.nf)}` : ''}`)
}
