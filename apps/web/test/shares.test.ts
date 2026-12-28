import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import {
  canonicalId,
  handle,
  memoryStore,
  parseSecurityHeaders,
  purgeExpired,
  TTL_MS,
  validateCreate,
  type Deps,
  type ShareBody,
} from '../worker/shares'
import { createShortLink, encodeNinjaFill, fetchShare, shareApiRoot, shareIdFromSearch } from '@/lib/pobLink'

const code = readFileSync(fileURLToPath(new URL('../../../packages/core/test/reference/ninja-default/code.txt', import.meta.url)), 'utf8').trim()
const code2 = readFileSync(fileURLToPath(new URL('../../../packages/core/test/reference/pob2-own/code.txt', import.meta.url)), 'utf8').trim()
const headersText = readFileSync(fileURLToPath(new URL('../public/_headers', import.meta.url)), 'utf8')
const securityHeaders = parseSecurityHeaders(headersText)

const ORIGIN = 'https://site.test'
const T0 = Date.UTC(2026, 11, 1, 12)

function setup(over: Partial<Deps> = {}) {
  const store = memoryStore()
  let now = T0
  const assets = {
    fetch: vi.fn(async (req: Request | URL | string) => {
      const path = new URL(typeof req === 'string' ? req : req instanceof URL ? req.href : req.url).pathname
      if (path === '/404.html') return new Response(null, { status: 307, headers: { Location: '/404' } })
      return new Response('<html>not found page</html>', { status: 200, headers: { 'Content-Type': 'text/html' } })
    }),
  }
  const deps: Deps = { store, assets, now: () => now, dailyCap: 1000, securityHeaders, ...over }
  return { store, deps, assets, setNow: (t: number) => (now = t) }
}

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(`${ORIGIN}/api/shares`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
const get = (path: string, method = 'GET') => new Request(`${ORIGIN}${path}`, { method })

describe('share ids', () => {
  it('are deterministic, 11 base62 characters, and differ per build', async () => {
    const a: ShareBody = { code, box: 'ninja', config: 'ninja', nf: '' }
    const id = await canonicalId(a)
    expect(id).toMatch(/^[0-9A-Za-z]{11}$/)
    expect(await canonicalId({ ...a })).toBe(id)
    expect(await canonicalId({ ...a, code: code2 })).not.toBe(id)
    expect(await canonicalId({ ...a, box: 'pob', config: 'own' })).not.toBe(id)
  })

  it('canonicalise like a #pob= link: whitespace, and no config toggle outside the PoB2 box', () => {
    expect(validateCreate({ code: `${code.slice(0, 50)}\n ${code.slice(50)}`, config: 'own' })).toEqual({ code, box: 'ninja', config: 'ninja', nf: '' })
    expect(validateCreate({ code, box: 'pob' })).toEqual({ code, box: 'pob', config: 'ninja', nf: '' })
  })

  it('de-duplicate: the same build twice gives the same id and refreshes its expiry', async () => {
    const { deps, store, setNow } = setup()
    const r1 = await handle(post({ code }), deps)
    expect(r1.status).toBe(201)
    const { id } = (await r1.json()) as { id: string }
    setNow(T0 + 10 * 86_400_000)
    const r2 = await handle(post({ code }), deps)
    expect(((await r2.json()) as { id: string }).id).toBe(id)
    expect(store.rows.size).toBe(1)
    expect(store.rows.get(id)!.expiresAt).toBe(T0 + 10 * 86_400_000 + TTL_MS)
    expect(store.rows.get(id)!.createdAt).toBe(T0)
  })
})

describe('POST /api/shares validation', () => {
  it('rejects a body over 64 KB with 413', async () => {
    const { deps } = setup()
    expect((await handle(post({ code: `${code}${'A'.repeat(70_000)}` }), deps)).status).toBe(413)
  })

  it('rejects codes outside the base64url charset or without the zlib header byte', async () => {
    const { deps } = setup()
    expect((await handle(post({ code: `${code.slice(0, 200)}+/` }), deps)).status).toBe(400)
    expect((await handle(post({ code: 'hello world' }), deps)).status).toBe(400)
    // Valid base64url, but decodes to a first byte that is not 0x78.
    expect((await handle(post({ code: `AAAA${code.slice(4)}` }), deps)).status).toBe(400)
    expect((await handle(post('not json'), deps)).status).toBe(400)
  })

  it('rejects unknown box/config values and an oversized or non-object nf', async () => {
    const { deps } = setup()
    expect((await handle(post({ code, box: 'other' }), deps)).status).toBe(400)
    expect((await handle(post({ code, box: 'pob', config: 'weird' }), deps)).status).toBe(400)
    expect((await handle(post({ code, nf: 'A'.repeat(5000) }), deps)).status).toBe(400)
    expect((await handle(post({ code, nf: 'WzFd' }), deps)).status).toBe(400) // base64url of [1]: not an object
    expect((await handle(post({ code, nf: encodeNinjaFill({ ward: 5 }) }), deps)).status).toBe(201)
  })

  it('refuses a cross-origin POST', async () => {
    const { deps } = setup()
    expect((await handle(post({ code }, { Origin: 'https://evil.test' }), deps)).status).toBe(403)
    expect((await handle(post({ code }, { Origin: ORIGIN }), deps)).status).toBe(201)
  })

  it('stops at the global daily cap and resets the next UTC day', async () => {
    const { deps, setNow } = setup({ dailyCap: 2 })
    expect((await handle(post({ code }), deps)).status).toBe(201)
    expect((await handle(post({ code: code2 }), deps)).status).toBe(201)
    expect((await handle(post({ code }), deps)).status).toBe(429)
    setNow(Date.UTC(2026, 11, 2, 0, 0, 1))
    expect((await handle(post({ code }), deps)).status).toBe(201)
  })

  it('answers 409 rather than overwrite a different live build on an id collision', async () => {
    const { deps, store } = setup()
    const id = await canonicalId({ code, box: 'ninja', config: 'ninja', nf: '' })
    store.rows.set(id, { body: '{"other":true}', createdAt: T0, expiresAt: T0 + TTL_MS })
    expect((await handle(post({ code }), deps)).status).toBe(409)
    // An expired holder is replaced.
    store.rows.set(id, { body: '{"other":true}', createdAt: 0, expiresAt: T0 - 1 })
    expect((await handle(post({ code }), deps)).status).toBe(201)
  })
})

describe('GET /api/shares/<id>', () => {
  it('returns the stored build, rejects a malformed id, and 404s once expired', async () => {
    const { deps, setNow, store } = setup()
    const { id } = (await (await handle(post({ code, box: 'pob', config: 'own' }), deps)).json()) as { id: string }
    const ok = await handle(get(`/api/shares/${id}`), deps)
    expect(ok.status).toBe(200)
    expect(ok.headers.get('Cache-Control')).toBe('no-store')
    expect(await ok.json()).toEqual({ code, box: 'pob', config: 'own', nf: '' })
    expect((await handle(get('/api/shares/short'), deps)).status).toBe(400)
    expect((await handle(get('/api/shares/abc-def_ghi'), deps)).status).toBe(400)
    expect((await handle(get('/api/shares/AAAAAAAAAAA'), deps)).status).toBe(404)
    setNow(T0 + TTL_MS + 1)
    expect((await handle(get(`/api/shares/${id}`), deps)).status).toBe(404)
    await purgeExpired(store, T0 + TTL_MS + 1)
    expect(store.rows.size).toBe(0)
  })
})

describe('when the database is down', () => {
  const down = () => Promise.reject(new Error('D1_ERROR'))

  it('answers 503 JSON with Retry-After on create and read, and logs it', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { deps, store } = setup()
    store.countCreate = down
    store.get = down
    for (const req of [post({ code }), get('/api/shares/abcdefghijk')]) {
      const res = await handle(req, deps)
      expect(res.status).toBe(503)
      expect(res.headers.get('Retry-After')).toBe('60')
      expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff')
      expect(await res.json()).toEqual({ error: 'shares are unavailable right now' })
    }
    expect(log).toHaveBeenCalledTimes(2)
    log.mockRestore()
  })

  it('still redirects a link-preview crawler', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { deps, store } = setup({ rewriteTags: (page) => page })
    store.get = down
    const res = await handle(new Request(`${ORIGIN}/character/abcdefghijk`, { headers: { 'User-Agent': 'Discordbot/2.0' } }), deps)
    expect(res.status).toBe(302)
    expect(log).toHaveBeenCalledTimes(1)
    log.mockRestore()
  })
})

describe('routing', () => {
  it('302s /character/<id> (with or without the slash) to /character/?s=<id>', async () => {
    const { deps } = setup()
    for (const path of ['/character/PH4U100St7f', '/character/PH4U100St7f/']) {
      const r = await handle(get(path), deps)
      expect(r.status).toBe(302)
      expect(r.headers.get('Location')).toBe('/character/?s=PH4U100St7f')
    }
    expect((await handle(get('/character/PH4U100St7f', 'HEAD'), deps)).status).toBe(302)
  })

  it('serves the 404 page with status 404 for anything else, including near-miss character paths', async () => {
    const { deps, assets } = setup()
    for (const path of ['/nope', '/character/index.txtx', '/character/tooShortId', '/character/a/b']) {
      const r = await handle(get(path), deps)
      expect(r.status).toBe(404)
      expect(await r.text()).toContain('not found page')
    }
    expect(new URL((assets.fetch.mock.calls[0]![0] as URL).href).pathname).toBe('/404')
    expect((await handle(get('/api/other'), deps)).status).toBe(404)
    expect((await handle(get('/api/shares'), deps)).status).toBe(405)
  })

  it('puts the _headers security set on every response it makes', async () => {
    const { deps } = setup()
    expect(securityHeaders['X-Frame-Options']).toBe('DENY')
    expect(securityHeaders['Content-Security-Policy']).toContain("default-src 'self'")
    const responses = [
      await handle(post({ code }), deps),
      await handle(get('/api/shares/AAAAAAAAAAA'), deps),
      await handle(get('/character/PH4U100St7f'), deps),
      await handle(get('/nope'), deps),
    ]
    for (const r of responses) {
      for (const k of ['X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Strict-Transport-Security', 'Content-Security-Policy']) {
        expect(r.headers.get(k), k).toBeTruthy()
      }
    }
    // The 404 page gets the site CSP (inline-script hashes included); API responses a locked-down one.
    expect(responses[3]!.headers.get('Content-Security-Policy')).toBe(securityHeaders['Content-Security-Policy'])
    expect(responses[0]!.headers.get('Content-Security-Policy')).toContain("default-src 'none'")
  })
})

describe('client: short links fall back to the long link', () => {
  const href = `${ORIGIN}/character/`
  const jsonRes = (status: number, data: unknown) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })

  it('are off without a base, and refuse a plain-http remote base', () => {
    expect(shareApiRoot(href, '')).toBeNull()
    expect(shareApiRoot(href, 'http://api.test')).toBeNull()
    expect(shareApiRoot(href, '/')?.href).toBe(`${ORIGIN}/`)
  })

  it('returns the short link on success', async () => {
    const fetchImpl = vi.fn(async () => jsonRes(201, { id: 'PH4U100St7f' }))
    expect(await createShortLink(href, { code }, { base: '/', fetchImpl })).toBe(`${ORIGIN}/character/PH4U100St7f`)
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [URL, RequestInit]
    expect(url.href).toBe(`${ORIGIN}/api/shares`)
    expect(JSON.parse(init.body as string)).toEqual({ code, box: 'ninja', config: 'ninja', nf: '' })
  })

  it('returns null on a network error, a non-2xx, an HTML answer, or a malformed id', async () => {
    const cases: (() => Promise<Response>)[] = [
      async () => Promise.reject(new TypeError('Failed to fetch')),
      async () => jsonRes(500, { error: 'x' }),
      async () => jsonRes(429, { error: 'cap' }),
      async () => new Response('<!doctype html><title>404</title>', { status: 200, headers: { 'Content-Type': 'text/html' } }),
      async () => jsonRes(201, { id: '../../etc' }),
    ]
    for (const c of cases) expect(await createShortLink(href, { code }, { base: '/', fetchImpl: c as typeof fetch })).toBeNull()
  })

  it('times out to null', async () => {
    const hang = ((_u: unknown, init: RequestInit) =>
      new Promise((_r, reject) => init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))))) as typeof fetch
    expect(await createShortLink(href, { code }, { base: '/', fetchImpl: hang, timeoutMs: 20 })).toBeNull()
  })

  it('reads ?s= and a stored build through the #pob= parser', async () => {
    expect(shareIdFromSearch('?s=PH4U100St7f')).toBe('PH4U100St7f')
    expect(shareIdFromSearch('?s=bad')).toBeNull()
    const nf = encodeNinjaFill({ ward: 9 })
    const ok = async () => jsonRes(200, { code, box: 'pob', config: 'own', nf })
    expect(await fetchShare(href, 'PH4U100St7f', { base: '/', fetchImpl: ok as typeof fetch })).toEqual({ code, box: 'pob', config: 'own', ninja: { ward: 9 } })
    const bad = async () => jsonRes(200, { code: 'not a code', box: 'pob' })
    expect(await fetchShare(href, 'PH4U100St7f', { base: '/', fetchImpl: bad as typeof fetch })).toBeNull()
    const html = async () => new Response('<html>', { status: 200, headers: { 'Content-Type': 'text/html' } })
    expect(await fetchShare(href, 'PH4U100St7f', { base: '/', fetchImpl: html as typeof fetch })).toBeNull()
  })
})
