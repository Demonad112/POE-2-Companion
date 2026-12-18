import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import { handle, memoryStore, parseSecurityHeaders, TTL_MS, type Deps, type PreviewTags } from '../worker/shares'
import { createShortLink } from '@/lib/pobLink'

const code = readFileSync(fileURLToPath(new URL('../../../packages/core/test/reference/ninja-default/code.txt', import.meta.url)), 'utf8').trim()
const securityHeaders = parseSecurityHeaders(readFileSync(fileURLToPath(new URL('../public/_headers', import.meta.url)), 'utf8'))

const ORIGIN = 'https://site.test'
const T0 = Date.UTC(2026, 11, 1, 12)
const DISCORD = 'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)'
const PREVIEW = { name: 'Zaltys', cls: 'Witch', asc: 'Lich', level: 96, skill: 'Essence Drain' }

const STATIC_PAGE = '<html><head><title>Character Import</title></head><body>generic</body></html>'

function setup() {
  const store = memoryStore()
  let now = T0
  const assets = {
    fetch: vi.fn(async (req: Request | URL | string) => {
      const path = new URL(typeof req === 'string' ? req : req instanceof URL ? req.href : req.url).pathname
      return path === '/character/'
        ? new Response(STATIC_PAGE, { status: 200, headers: { 'Content-Type': 'text/html' } })
        : new Response('<html>not found page</html>', { status: 200, headers: { 'Content-Type': 'text/html' } })
    }),
  }
  // HTMLRewriter is a Workers global (worker/previewTags.ts); here a stand-in records what it is asked to write.
  const written: PreviewTags[] = []
  const rewriteTags = vi.fn((page: Response, tags: PreviewTags) => {
    written.push(tags)
    return page
  })
  const deps: Deps = { store, assets, now: () => now, dailyCap: 1000, securityHeaders, rewriteTags }
  return { store, deps, assets, written, rewriteTags, setNow: (t: number) => (now = t) }
}

const post = (body: unknown) =>
  new Request(`${ORIGIN}/api/shares`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
const short = (id: string, ua = DISCORD, method = 'GET') => new Request(`${ORIGIN}/character/${id}`, { method, headers: { 'User-Agent': ua } })
const create = async (deps: Deps, extra: Record<string, unknown> = {}) =>
  ((await (await handle(post({ code, ...extra }), deps)).json()) as { id: string }).id

describe('F11 share previews: storing', () => {
  it('stores a validated preview beside the share without changing the share body or id', async () => {
    const { deps, store } = setup()
    const plain = await create(deps)
    const withPreview = await create(deps, { preview: PREVIEW })
    expect(withPreview).toBe(plain)
    expect(JSON.parse(store.rows.get(plain)!.body)).toEqual({ code, box: 'ninja', config: 'ninja', nf: '' })
    expect(JSON.parse(store.rows.get(`preview:${plain}`)!.body)).toEqual(PREVIEW)
    expect(store.rows.get(`preview:${plain}`)!.expiresAt).toBe(T0 + TTL_MS)
  })

  it('keeps only the five fields: an account name, markup or a bad name in the request never reaches storage', async () => {
    const { deps, store } = setup()
    const id = await create(deps, { preview: { ...PREVIEW, name: '<b>x</b>', account: 'SecretAcct', asc: '<img src=x onerror=alert(1)>', skill: 'Essence Drain' } })
    const stored = JSON.parse(store.rows.get(`preview:${id}`)!.body)
    expect(stored).toEqual({ name: null, cls: 'Witch', asc: null, level: 96, skill: 'Essence Drain' })
    expect(store.rows.get(`preview:${id}`)!.body).not.toMatch(/SecretAcct|<img|<b>/)
  })

  it('stores nothing for a missing or empty preview, and the preview row is not readable as a share', async () => {
    const { deps, store } = setup()
    const id = await create(deps, { preview: { name: 'only a name' } })
    expect(store.rows.has(`preview:${id}`)).toBe(false)
    await create(deps, { preview: PREVIEW })
    expect((await handle(new Request(`${ORIGIN}/api/shares/preview:${id}`), deps)).status).toBe(400)
  })
})

describe('F11 share previews: the card', () => {
  it('gives a link-preview crawler the character page with the preview text, as a 200 on the short link', async () => {
    const { deps, written } = setup()
    const id = await create(deps, { preview: PREVIEW })
    const res = await handle(short(id), deps)
    expect(res.status).toBe(200)
    expect(await res.text()).toBe(STATIC_PAGE)
    expect(res.headers.get('Content-Type')).toMatch(/text\/html/)
    expect(res.headers.get('Vary')).toBe('User-Agent')
    expect(written).toEqual([
      {
        title: 'Zaltys, Level 96 Lich — PoE2 Endgame Companion',
        description: 'Lich (Witch), level 96, main skill Essence Drain. Open the build to see what to fix first.',
        url: `${ORIGIN}/character/${id}`,
      },
    ])
  })

  it('never writes an account name: the tags come from the five preview fields only', async () => {
    const { deps, written } = setup()
    const id = await create(deps, { preview: { ...PREVIEW, account: 'SecretAcct' } })
    await handle(short(id), deps)
    expect(JSON.stringify(written)).not.toContain('SecretAcct')
  })

  it('keeps the redirect for browsers, so the short link opens the build', async () => {
    const { deps, rewriteTags } = setup()
    const id = await create(deps, { preview: PREVIEW })
    const res = await handle(short(id, 'Mozilla/5.0 (X11; Linux x86_64) Chrome/130.0 Safari/537.36'), deps)
    expect(res.status).toBe(302)
    expect(res.headers.get('Location')).toBe(`/character/?s=${id}`)
    expect(rewriteTags).not.toHaveBeenCalled()
  })

  it('gives the generic card (the redirect) to a share without a preview, an unknown id and an expired share', async () => {
    const { deps, setNow, rewriteTags } = setup()
    const bare = await create(deps)
    expect((await handle(short(bare), deps)).status).toBe(302)
    expect((await handle(short('AAAAAAAAAAA'), deps)).status).toBe(302)
    const id = await create(deps, { preview: PREVIEW })
    setNow(T0 + TTL_MS + 1)
    expect((await handle(short(id), deps)).status).toBe(302)
    expect(rewriteTags).not.toHaveBeenCalled()
  })

  it('falls back to the redirect when the stored preview is corrupt, and when no rewriter is wired', async () => {
    const { deps, store } = setup()
    const id = await create(deps, { preview: PREVIEW })
    store.rows.set(`preview:${id}`, { body: '{not json', createdAt: T0, expiresAt: T0 + TTL_MS })
    expect((await handle(short(id), deps)).status).toBe(302)
    store.rows.set(`preview:${id}`, { body: JSON.stringify(PREVIEW), createdAt: T0, expiresAt: T0 + TTL_MS })
    expect((await handle(short(id), { ...deps, rewriteTags: undefined })).status).toBe(302)
  })

  it('answers HEAD from a crawler without a body', async () => {
    const { deps } = setup()
    const id = await create(deps, { preview: PREVIEW })
    const res = await handle(short(id, DISCORD, 'HEAD'), deps)
    expect(res.status).toBe(200)
    expect(await res.text()).toBe('')
  })
})

describe('F11 share previews: the client', () => {
  it('sends the preview with the share, and omits it when there is none', async () => {
    const bodies: unknown[] = []
    const fetchImpl = (async (_url: URL, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)))
      return new Response(JSON.stringify({ id: 'AAAAAAAAAAA' }), { status: 201, headers: { 'Content-Type': 'application/json' } })
    }) as unknown as typeof fetch
    const opts = { base: '/', fetchImpl }
    await createShortLink(`${ORIGIN}/character/`, { code, preview: PREVIEW }, opts)
    await createShortLink(`${ORIGIN}/character/`, { code }, opts)
    expect(bodies[0]).toMatchObject({ preview: PREVIEW })
    expect(bodies[1]).not.toHaveProperty('preview')
  })
})
