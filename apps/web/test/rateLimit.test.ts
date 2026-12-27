/** LAUNCH-RL: per-client burst limits in front of the API routes that write to D1 or fetch upstream. */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import { checkLimit, LIMIT_PERIOD_S, limitedRoute, type Limiter } from '../worker/rateLimit'
import { parseSecurityHeaders } from '../worker/shares'

const securityHeaders = parseSecurityHeaders(readFileSync(fileURLToPath(new URL('../public/_headers', import.meta.url)), 'utf8'))
const deps = { securityHeaders }

/** A limiter that allows `allowed` calls per key, recording the keys it saw. */
function fakeLimiter(allowed: number) {
  const seen = new Map<string, number>()
  const limiter: Limiter = {
    limit: vi.fn(async ({ key }: { key: string }) => {
      const n = (seen.get(key) ?? 0) + 1
      seen.set(key, n)
      return { success: n <= allowed }
    }),
  }
  return { limiter, seen }
}

describe('limitedRoute', () => {
  it('limits share creation, the error beacon and the link proxy', () => {
    expect(limitedRoute('POST', '/api/shares')).toBe('share-create')
    expect(limitedRoute('POST', '/api/err')).toBe('err')
    expect(limitedRoute('GET', '/api/pob-link')).toBe('pob-link')
  })
  it('never limits reads, short links or pages', () => {
    expect(limitedRoute('GET', '/api/shares/abc123')).toBeNull()
    expect(limitedRoute('GET', '/api/shares')).toBeNull()
    expect(limitedRoute('GET', '/character/abc123')).toBeNull()
    expect(limitedRoute('GET', '/nope')).toBeNull()
  })
})

describe('checkLimit', () => {
  it('lets requests through up to the limit, then answers 429 with Retry-After', async () => {
    const { limiter } = fakeLimiter(2)
    expect(await checkLimit(limiter, 'err', '203.0.113.1', deps)).toBeNull()
    expect(await checkLimit(limiter, 'err', '203.0.113.1', deps)).toBeNull()
    const res = await checkLimit(limiter, 'err', '203.0.113.1', deps)
    expect(res?.status).toBe(429)
    expect(res?.headers.get('Retry-After')).toBe(String(LIMIT_PERIOD_S))
    expect(res?.headers.get('Cache-Control')).toBe('no-store')
    expect(await res?.json()).toEqual({ error: expect.stringMatching(/too many requests/i) })
  })
  it('keys on route and client, so one client does not use up another client or route', async () => {
    const { limiter, seen } = fakeLimiter(1)
    expect(await checkLimit(limiter, 'err', '203.0.113.1', deps)).toBeNull()
    expect(await checkLimit(limiter, 'err', '203.0.113.2', deps)).toBeNull()
    expect(await checkLimit(limiter, 'share-create', '203.0.113.1', deps)).toBeNull()
    expect([...seen.keys()]).toEqual(['err:203.0.113.1', 'err:203.0.113.2', 'share-create:203.0.113.1'])
  })
  it('lets the request through with no binding, no client IP, or a limiter error', async () => {
    expect(await checkLimit(undefined, 'err', '203.0.113.1', deps)).toBeNull()
    const { limiter } = fakeLimiter(0)
    expect(await checkLimit(limiter, 'err', null, deps)).toBeNull()
    expect(limiter.limit).not.toHaveBeenCalled()
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const broken: Limiter = { limit: () => Promise.reject(new Error('down')) }
    expect(await checkLimit(broken, 'pob-link', '203.0.113.1', deps)).toBeNull()
    spy.mockRestore()
  })
})

// One home or phone connection holds a whole IPv6 /64, so a key on the full address is reset by picking another.
describe('checkLimit client key', () => {
  const keysFor = async (...ips: string[]) => {
    const { limiter, seen } = fakeLimiter(99)
    for (const ip of ips) await checkLimit(limiter, 'err', ip, deps)
    return [...seen.keys()]
  }
  it('counts one IPv6 /64 as one client, however the address is written', async () => {
    expect(await keysFor('2001:db8:1:2:aaaa::1', '2001:0DB8:0001:0002:ffff:ffff:ffff:ffff', '2001:db8:1:2::')).toEqual(['err:2001:db8:1:2'])
    expect(await keysFor('2001:db8::1', '2001:db8:0:1::1')).toEqual(['err:2001:db8:0:0', 'err:2001:db8:0:1'])
  })
  it('keeps IPv4 whole, including IPv4 written as IPv6', async () => {
    expect(await keysFor('203.0.113.1', '::ffff:203.0.113.2')).toEqual(['err:203.0.113.1', 'err:203.0.113.2'])
  })
})
