/**
 * 0.6: the anonymous error beacon. The Worker keeps per-day counts of fixed `kind:route` pairs and nothing else; the
 * client sends each kind once per page load, only when the Worker is configured.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ERR_ROUTES, ERR_TOTAL, errCounterName, handleErr, memoryCounters, type ErrDeps } from '../worker/errBeacon'
import { parseSecurityHeaders } from '../worker/shares'
import { errRoute, reportError, resetErrorBeacon } from '@/lib/errBeacon'
import { SITE_ROUTES } from '@/lib/routes'

const securityHeaders = parseSecurityHeaders(readFileSync(fileURLToPath(new URL('../public/_headers', import.meta.url)), 'utf8'))
const ORIGIN = 'https://site.test'
const T0 = Date.UTC(2026, 11, 11, 12)

function setup(over: Partial<ErrDeps> = {}) {
  const counters = memoryCounters()
  const deps: ErrDeps = { counters, now: () => T0, dailyCap: 3, securityHeaders, ...over }
  return { counters, deps }
}
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(`${ORIGIN}/api/err`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

describe('errCounterName', () => {
  it('names a known kind and route, folding unknown routes into other', () => {
    expect(errCounterName({ kind: 'render', route: 'character' })).toBe('err:render:character')
    expect(errCounterName({ kind: 'analyze', route: '/secret/path?name=me' })).toBe('err:analyze:other')
    expect(errCounterName({ kind: 'engine' })).toBe('err:engine:other')
  })

  it('rejects anything that is not a known kind, so free text is never stored', () => {
    expect(errCounterName({ kind: 'TypeError: x is undefined' })).toBeNull()
    expect(errCounterName(['render'])).toBeNull()
    expect(errCounterName(null)).toBeNull()
  })
})

describe('POST /api/err', () => {
  it('counts the pair and the day total, and answers 204 with the security headers', async () => {
    const { counters, deps } = setup()
    const res = await handleErr(post({ kind: 'render', route: 'atlas', message: 'ignored' }, { Origin: ORIGIN }), deps)
    expect(res.status).toBe(204)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(res.headers.get('Content-Security-Policy')).toContain("default-src 'none'")
    expect([...counters.counts]).toEqual([
      ['2026-12-11 err:_total', 1],
      ['2026-12-11 err:render:atlas', 1],
    ])
  })

  it('stops counting pairs past the daily cap, still answering 204', async () => {
    const { counters, deps } = setup()
    for (let i = 0; i < 5; i++) expect((await handleErr(post({ kind: 'uncaught', route: 'home' }), deps)).status).toBe(204)
    // The total stops one past the cap, so later beacons write nothing.
    expect(counters.counts.get(`2026-12-11 ${ERR_TOTAL}`)).toBe(4)
    expect(counters.counts.get('2026-12-11 err:uncaught:home')).toBe(3)
  })

  it('answers 204 when the store fails (migration not applied yet)', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { deps } = setup({ counters: { bump: () => Promise.reject(new Error('no such table: daily_counts')) } })
    expect((await handleErr(post({ kind: 'render' }), deps)).status).toBe(204)
    expect(err).toHaveBeenCalled()
    err.mockRestore()
  })

  it('refuses other methods, other origins, bad JSON, unknown kinds and big bodies', async () => {
    const { counters, deps } = setup()
    expect((await handleErr(new Request(`${ORIGIN}/api/err`), deps)).status).toBe(405)
    expect((await handleErr(post({ kind: 'render' }, { Origin: 'https://evil.test' }), deps)).status).toBe(403)
    expect((await handleErr(post('{nope'), deps)).status).toBe(400)
    expect((await handleErr(post({ kind: 'nope' }), deps)).status).toBe(400)
    expect((await handleErr(post({ kind: 'render', pad: 'x'.repeat(600) }), deps)).status).toBe(413)
    expect(counters.counts.size).toBe(0)
  })
})

describe('client beacon', () => {
  afterEach(() => {
    resetErrorBeacon()
    vi.unstubAllGlobals()
  })

  it('maps paths to the routes the Worker counts', () => {
    expect(errRoute('/')).toBe('home')
    expect(errRoute('/character/')).toBe('character')
    expect(errRoute('/character/abc123XYZ09')).toBe('character')
    // Retired route: an old client's report still counts.
    expect(errRoute('/whats' + '-new')).toBe('other')
    expect(errRoute('/some/where')).toBe('other')
    expect(errRoute('/base/atlas/', '/base')).toBe('atlas')
  })

  it('sends kind and route only, once per kind, to the configured Worker', () => {
    const sendBeacon = vi.fn<(url: string, body: Blob) => boolean>(() => true)
    vi.stubGlobal('window', { location: { href: `${ORIGIN}/character/?s=abc`, pathname: '/character/' } })
    vi.stubGlobal('navigator', { sendBeacon })
    expect(reportError('analyze', { base: '/' })).toBe(true)
    expect(reportError('analyze', { base: '/' })).toBe(false)
    expect(sendBeacon).toHaveBeenCalledTimes(1)
    expect(sendBeacon.mock.calls[0]![0]).toBe(`${ORIGIN}/api/err`)
    return sendBeacon.mock.calls[0]![1].text().then((t) => expect(JSON.parse(t)).toEqual({ kind: 'analyze', route: 'character' }))
  })

  it('sends nothing when the Worker is not configured', () => {
    const sendBeacon = vi.fn(() => true)
    vi.stubGlobal('window', { location: { href: `${ORIGIN}/`, pathname: '/' } })
    vi.stubGlobal('navigator', { sendBeacon })
    expect(reportError('render', { base: '' })).toBe(false)
    expect(sendBeacon).not.toHaveBeenCalled()
  })
})

describe('one route list (F3)', () => {
  it("the Worker counts exactly the site's routes, plus home and other", () => {
    const site = SITE_ROUTES.filter((r) => r !== '')
    expect([...ERR_ROUTES].sort()).toEqual(['home', ...site, 'other'].sort())
  })

  it('the client names every site route instead of folding it into other', () => {
    for (const r of SITE_ROUTES) expect(errRoute(`/${r}/`)).toBe(r || 'home')
    expect(errRoute('/start/')).toBe('start')
    expect(errRoute('/campaign/')).toBe('campaign')
    expect(errRoute('/builds/')).toBe('builds')
  })
})
