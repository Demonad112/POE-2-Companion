/**
 * Tier 1: `/api/pob-link` on the site's own Worker. Validation happens before any URL is built, the upstream URL is a
 * fixed per-site template, codes are cached for long and "no build" briefly, busy answers are never cached, and only
 * upstream reads count towards the daily cap. The response shape is the one `fetchSiteCode` (ImportBar) reads.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import { BUILD_SITE_ID, BUILD_SITE_IDS } from '@poe2/core'
import { memoryCounters } from '../worker/errBeacon'
import {
  POB_LINK_COUNTER,
  POB_LINK_HIT_TTL_S,
  POB_LINK_ID,
  POB_LINK_IDS,
  POB_LINK_MAX_BYTES,
  POB_LINK_MISS_TTL_S,
  POB_LINK_SITES,
  cacheKey,
  codeFromBody,
  handlePobLink,
  type PobLinkCache,
  type PobLinkDeps,
} from '../worker/pobLink'
import { parseSecurityHeaders } from '../worker/shares'

const code = readFileSync(fileURLToPath(new URL('../../../packages/core/test/reference/ninja-default/code.txt', import.meta.url)), 'utf8').trim()
const securityHeaders = parseSecurityHeaders(readFileSync(fileURLToPath(new URL('../public/_headers', import.meta.url)), 'utf8'))
const ORIGIN = 'https://site.test'
const DAY = '2026-12-11'

function memoryCache(): PobLinkCache & { rows: Map<string, { value: string; ttl: number }> } {
  const rows = new Map<string, { value: string; ttl: number }>()
  return {
    rows,
    async get(k) {
      return rows.get(k)?.value ?? null
    },
    async put(k, value, o) {
      rows.set(k, { value, ttl: o.expirationTtl })
    },
  }
}

function setup(upstream: (url: string) => Response | Promise<Response>, over: Partial<PobLinkDeps> = {}) {
  const cache = memoryCache()
  const counters = memoryCounters()
  const pending: Promise<unknown>[] = []
  const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async (url) => upstream(url))
  const deps: PobLinkDeps = {
    cache,
    counters,
    fetch,
    now: () => Date.UTC(2026, 11, 11, 9),
    dailyCap: 100,
    waitUntil: (p) => void pending.push(p),
    securityHeaders,
    ...over,
  }
  return { cache, counters, fetch, deps, settle: () => Promise.all(pending) }
}
const get = (site: string, id: string, method = 'GET') =>
  new Request(`${ORIGIN}/api/pob-link?site=${encodeURIComponent(site)}&id=${encodeURIComponent(id)}`, { method })

describe('site table', () => {
  it('uses PoB2 BuildSiteTools download URLs and the core id rule', () => {
    expect(POB_LINK_SITES.pobbin('abc')).toBe('https://pobb.in/pob/abc')
    expect(POB_LINK_SITES.maxroll('abc')).toBe('https://maxroll.gg/poe2/api/pob/abc')
    expect(POB_LINK_SITES.poe2db('abc')).toBe('https://poe2db.tw/pob/abc/raw')
    expect(POB_LINK_SITES.pastebin('abc')).toBe('https://pastebin.com/raw/abc')
    expect(POB_LINK_SITES.rentry('abc')).toBe('https://rentry.co/paste/abc/raw')
    expect(POB_LINK_ID.source).toBe(BUILD_SITE_ID.source)
  })

  it('uses the same per-site id shapes as core, each inside the shared id rule', () => {
    for (const site of Object.keys(POB_LINK_SITES) as (keyof typeof POB_LINK_SITES)[]) {
      expect(POB_LINK_IDS[site].source, site).toBe(BUILD_SITE_IDS[site].source)
      expect(POB_LINK_IDS[site].flags, site).toBe('')
    }
    expect(Object.keys(POB_LINK_IDS).sort()).toEqual(Object.keys(POB_LINK_SITES).sort())
  })
})

describe('codeFromBody', () => {
  it('reads a raw code, a wrapped one, or a JSON field', () => {
    expect(codeFromBody(`\n${code}\n`)).toBe(code)
    expect(codeFromBody(JSON.stringify({ id: 'x', pobCode: code }))).toBe(code)
  })
  it('is null for HTML, bad JSON or JSON without a code', () => {
    expect(codeFromBody('<html>Cloudflare</html>')).toBeNull()
    expect(codeFromBody('{nope')).toBeNull()
    expect(codeFromBody('{"a":1,"b":"short"}')).toBeNull()
  })
})

describe('GET /api/pob-link', () => {
  it('validates site and id before any request, so no URL is built from bad input', async () => {
    const { fetch, deps, counters } = setup(() => new Response(code))
    for (const [site, id] of [
      ['poeninja', 'abc'],
      ['evil.test', 'abc'],
      ['__proto__', 'abc'],
      ['pobbin', '../admin'],
      ['pobbin', 'a.b'],
      ['pobbin', 'x'.repeat(41)],
      ['pobbin', ''],
      ['pobbin', 'abc'],
      ['pastebin', 'abc'],
      ['pastebin', 'abcd12345'],
      ['maxroll', 'ab_cd'],
      ['poe2db', 'x'.repeat(17)],
      ['rentry', 'a'],
    ] as const) {
      const res = await handlePobLink(get(site, id), deps)
      expect(res.status, `${site} ${id}`).toBe(400)
      expect(((await res.json()) as { error: string }).error).toMatch(/paste the code/i)
    }
    expect(fetch).not.toHaveBeenCalled()
    expect(counters.counts.size).toBe(0)
  })

  it('answers 405 for other methods', async () => {
    const { deps } = setup(() => new Response(code))
    expect((await handlePobLink(get('pobbin', 'abcDEF', 'POST'), deps)).status).toBe(405)
  })

  it('returns the code, caches it for 30 days, and serves the next read from cache without counting', async () => {
    const { fetch, deps, cache, counters, settle } = setup(() => new Response(code))
    const res = await handlePobLink(get('pobbin', 'Ab_1-x'), deps)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ code })
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=86400')
    expect(res.headers.get('Content-Security-Policy')).toContain("default-src 'none'")
    expect(fetch.mock.calls[0]![0]).toBe('https://pobb.in/pob/Ab_1-x')
    expect(fetch.mock.calls[0]![1].redirect).toBe('manual')
    await settle()
    expect(cache.rows.get(cacheKey('pobbin', 'Ab_1-x'))).toEqual({ value: code, ttl: POB_LINK_HIT_TTL_S })
    const again = await handlePobLink(get('pobbin', 'Ab_1-x'), deps)
    expect(await again.json()).toEqual({ code })
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(counters.counts.get(`${DAY} ${POB_LINK_COUNTER}`)).toBe(1)
  })

  it('caches "no build" for 10 minutes and answers it from cache', async () => {
    const { fetch, deps, cache, settle } = setup(() => new Response('<html>not a code</html>'))
    const res = await handlePobLink(get('pastebin', 'abcd1234'), deps)
    expect(res.status).toBe(404)
    expect(((await res.json()) as { error: string }).error).toMatch(/Pastebin has no build/)
    await settle()
    expect(cache.rows.get(cacheKey('pastebin', 'abcd1234'))).toEqual({ value: '-', ttl: POB_LINK_MISS_TTL_S })
    expect((await handlePobLink(get('pastebin', 'abcd1234'), deps)).status).toBe(404)
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('treats upstream 404 as no build', async () => {
    const { deps } = setup(() => new Response('gone', { status: 404 }))
    expect((await handlePobLink(get('rentry', 'abc'), deps)).status).toBe(404)
  })

  it('passes busy upstreams on as 503 with a capped Retry-After, and never caches them', async () => {
    const { deps, cache, settle } = setup(() => new Response('slow down', { status: 429, headers: { 'Retry-After': '600' } }))
    const res = await handlePobLink(get('maxroll', 'abcd'), deps)
    expect(res.status).toBe(503)
    expect(res.headers.get('Retry-After')).toBe('60')
    await settle()
    expect(cache.rows.size).toBe(0)
  })

  it('answers 503 on a network error or timeout', async () => {
    const { deps } = setup(() => Promise.reject(new Error('timeout')))
    const res = await handlePobLink(get('poe2db', 'abcd'), deps)
    expect(res.status).toBe(503)
    expect(res.headers.get('Retry-After')).toBe('10')
  })

  it('answers 503 when the upstream times out or drops partway through its body', async () => {
    const { deps, cache } = setup(() => new Response(new ReadableStream({ pull: (c) => c.error(new DOMException('timed out', 'TimeoutError')) })))
    const res = await handlePobLink(get('pobbin', 'abcdefgh'), deps)
    expect(res.status).toBe(503)
    expect(res.headers.get('Retry-After')).toBe('10')
    expect(cache.rows.size).toBe(0)
  })

  it('reports other upstream failures as 502 without caching', async () => {
    const { deps, cache, settle } = setup(() => new Response('oops', { status: 500 }))
    const res = await handlePobLink(get('pobbin', 'abcDEF'), deps)
    expect(res.status).toBe(502)
    expect(((await res.json()) as { error: string }).error).toMatch(/answered 500/)
    await settle()
    expect(cache.rows.size).toBe(0)
  })

  it('rejects an oversize body, declared or streamed', async () => {
    const declared = setup(() => new Response('x', { headers: { 'Content-Length': String(POB_LINK_MAX_BYTES + 1) } }))
    expect((await handlePobLink(get('pobbin', 'abcDEF'), declared.deps)).status).toBe(502)
    const streamed = setup(() => new Response('x'.repeat(POB_LINK_MAX_BYTES + 1)))
    expect((await handlePobLink(get('pobbin', 'abcDEF'), streamed.deps)).status).toBe(502)
  })

  it('follows a redirect on the same host only', async () => {
    const same = setup((url) =>
      url.endsWith('/abcDEF') ? new Response(null, { status: 302, headers: { Location: '/pob/def' } }) : new Response(code),
    )
    expect((await handlePobLink(get('pobbin', 'abcDEF'), same.deps)).status).toBe(200)
    expect(same.fetch.mock.calls.map((c) => c[0])).toEqual(['https://pobb.in/pob/abcDEF', 'https://pobb.in/pob/def'])
    const other = setup(() => new Response(null, { status: 302, headers: { Location: 'http://169.254.169.254/latest' } }))
    expect((await handlePobLink(get('pobbin', 'abcDEF'), other.deps)).status).toBe(502)
    expect(other.fetch).toHaveBeenCalledTimes(1)
  })

  it('enforces the daily cap on upstream reads with 429 and Retry-After', async () => {
    const { deps, fetch } = setup(() => new Response(code), { dailyCap: 1, cache: null })
    expect((await handlePobLink(get('pobbin', 'aaaaaa'), deps)).status).toBe(200)
    const res = await handlePobLink(get('pobbin', 'bbbbbb'), deps)
    expect(res.status).toBe(429)
    expect(res.headers.get('Retry-After')).toBe('60')
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('fails closed when the counter store is unavailable', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { deps, fetch } = setup(() => new Response(code), { counters: { bump: () => Promise.reject(new Error('no table')) } })
    expect((await handlePobLink(get('pobbin', 'abcDEF'), deps)).status).toBe(503)
    expect(fetch).not.toHaveBeenCalled()
    err.mockRestore()
  })

  it('works without a KV binding, reading upstream each time', async () => {
    const { deps, fetch } = setup(() => new Response(code), { cache: null })
    await handlePobLink(get('pobbin', 'abcDEF'), deps)
    await handlePobLink(get('pobbin', 'abcDEF'), deps)
    expect(fetch).toHaveBeenCalledTimes(2)
  })
})

describe('pob-link outcome logging', () => {
  const ID = 'SecretId123'
  const spy = () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    return { log, warn, done: () => (log.mockRestore(), warn.mockRestore()) }
  }
  const logged = (fn: { mock: { calls: unknown[][] } }) => fn.mock.calls.map((c) => c[0] as Record<string, unknown>)

  it('logs one line per request with site and outcome, never the id or code', async () => {
    const { log, done } = spy()
    try {
      const { deps, settle } = setup(() => new Response(code))
      await handlePobLink(get('pobbin', ID), deps)
      await settle()
      await handlePobLink(get('pobbin', ID), deps)
      const miss = setup(() => new Response('nope'))
      await handlePobLink(get('rentry', ID), miss.deps)
      await miss.settle()
      await handlePobLink(get('rentry', ID), miss.deps)
      await handlePobLink(get('maxroll', ID), setup(() => new Response('', { status: 503 })).deps)
      await handlePobLink(get('pobbin', ID), setup(() => new Response(code), { cache: null }).deps)
      expect(logged(log)).toEqual([
        { pobLink: 'code', site: 'pobbin', cache: true },
        { pobLink: 'hit', site: 'pobbin' },
        { pobLink: 'missing', site: 'rentry', cache: true },
        { pobLink: 'hit-missing', site: 'rentry' },
        { pobLink: 'busy', site: 'maxroll', cache: true },
        { pobLink: 'code', site: 'pobbin', cache: false },
      ])
      const text = JSON.stringify(log.mock.calls)
      expect(text).not.toContain(ID)
      expect(text).not.toContain(code.slice(0, 20))
    } finally {
      done()
    }
  })

  it('logs the cap and does not log rejected input', async () => {
    const { log, done } = spy()
    try {
      const { deps } = setup(() => new Response(code), { dailyCap: 0 })
      await handlePobLink(get('pobbin', '../x'), deps)
      await handlePobLink(get('pobbin', ID), deps)
      expect(logged(log)).toEqual([{ pobLink: 'capped', site: 'pobbin' }])
    } finally {
      done()
    }
  })

  it('warns on KV get and put failures and still answers from upstream', async () => {
    const { warn, done } = spy()
    try {
      const broken: PobLinkCache = {
        get: () => Promise.reject(new Error('kv get down')),
        put: () => Promise.reject(new Error('kv put down')),
      }
      const { deps, settle, fetch } = setup(() => new Response(code), { cache: broken })
      const res = await handlePobLink(get('pobbin', ID), deps)
      await settle()
      expect(res.status).toBe(200)
      expect(fetch).toHaveBeenCalledTimes(1)
      expect(warn.mock.calls.map((c) => c[0])).toEqual(['pob-link: cache get failed', 'pob-link: cache put failed'])
    } finally {
      done()
    }
  })
})
