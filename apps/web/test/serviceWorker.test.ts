import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The offline worker (public/sw.js), run against an in-memory Cache Storage.
 *
 * The data files are served cache-first, so the only thing that gets a
 * returning visitor new data after a deploy is the version in the worker's URL
 * (sw.js?v=<hash of the data files>, see next.config.ts). These tests hold the
 * worker to that: a new version drops the old caches and reads the files from
 * the network again. A browser test of the same thing depends on when Chromium
 * hands a page to a new worker, which is not deterministic.
 */
const source = readFileSync(resolve(__dirname, '../public/sw.js'), 'utf8')
const ORIGIN = 'https://example.test'

type Stores = Map<string, Map<string, Response>>

function worker(
  version: string,
  stores: Stores,
  network: (url: string) => Response,
  build?: string,
  /** URLs of the windows open when the worker installs. */
  openPages: string[] = [],
) {
  const handlers: Record<string, (e: unknown) => void> = {}
  const caches = {
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
    open: async (name: string) => {
      if (!stores.has(name)) stores.set(name, new Map())
      const store = stores.get(name)!
      const key = (r: Request | string) => (typeof r === 'string' ? new URL(r, ORIGIN).href : r.url)
      return {
        keys: async () => [...store.keys()].map((u) => new Request(u)),
        match: async (r: Request | string) => store.get(key(r))?.clone(),
        put: async (r: Request, res: Response) => void store.set(key(r), res),
      }
    },
  }
  const self = {
    location: { href: `${ORIGIN}/sw.js?v=${version}${build ? `&b=${build}` : ''}`, origin: ORIGIN },
    addEventListener: (type: string, fn: (e: unknown) => void) => (handlers[type] = fn),
    skipWaiting: async () => {},
    clients: { claim: async () => {}, matchAll: async () => openPages.map((url) => ({ url })) },
  }
  const fetch = async (r: Request | string) => network(typeof r === 'string' ? new URL(r, ORIGIN).href : r.url)
  new Function('self', 'caches', 'fetch', source)(self, caches, fetch)

  const settle = async (type: string, extra: object = {}) => {
    let done: Promise<unknown> = Promise.resolve()
    handlers[type]({ ...extra, waitUntil: (p: Promise<unknown>) => (done = p), respondWith: (p: Promise<unknown>) => (done = p) })
    return done
  }
  return {
    install: () => settle('install'),
    activate: () => settle('activate'),
    /** Whether the worker answers this request itself rather than leaving it to the network. */
    answers: (url: string) => {
      let answered = false
      handlers.fetch({ request: new Request(url), waitUntil: () => {}, respondWith: () => (answered = true) })
      return answered
    },
    get: async (path: string, init?: { mode: 'navigate' }) => {
      // A Request can't be built with mode 'navigate', so a navigation is a plain object the worker reads the same way.
      const request = init ? { url: `${ORIGIN}${path}`, method: 'GET', mode: 'navigate' } : new Request(`${ORIGIN}${path}`)
      const res = (await settle('fetch', { request })) as Response
      await new Promise((r) => setTimeout(r, 0)) // cache.put runs after the response is handed back
      return res.text()
    },
  }
}

describe('offline worker', () => {
  it('serves a data file from cache until the data version changes', async () => {
    const stores: Stores = new Map()
    let deployed = 'old data'
    const network = () => new Response(deployed)

    const before = worker('a', stores, network)
    await before.activate()
    expect(await before.get('/monster-stats.json')).toBe('old data')

    deployed = 'new data'
    // Same version: cache-first, so the stored copy wins.
    expect(await before.get('/monster-stats.json')).toBe('old data')

    // A deploy with new data registers the worker under a new version.
    const after = worker('b', stores, network)
    await after.activate()
    expect([...stores.keys()].filter((k) => k.endsWith('-a'))).toEqual([])
    expect(await after.get('/monster-stats.json')).toBe('new data')
    expect([...stores.keys()]).toContain('poe2-data-b')
  })

  it('drops the old shell cache on a new build and keeps the data cache', async () => {
    const stores: Stores = new Map()
    let deployed = 'old'
    const network = () => new Response(deployed)

    const before = worker('d1', stores, network, 'build1')
    await before.activate()
    await before.get('/')
    await before.get('/monster-stats.json')
    expect([...stores.keys()].sort()).toEqual(['poe2-data-d1', 'poe2-shell-build1'])

    // A code-only deploy: same data, new build.
    deployed = 'new'
    const after = worker('d1', stores, network, 'build2')
    await after.activate()
    expect(stores.has('poe2-shell-build1')).toBe(false)
    expect(stores.has('poe2-data-d1')).toBe(true)
    // The data copy survives the code deploy.
    expect(await after.get('/monster-stats.json')).toBe('old')
    expect(await after.get('/')).toBe('new')
    expect(stores.has('poe2-shell-build2')).toBe(true)
  })

  it('drops the old data cache on a new data version', async () => {
    const stores: Stores = new Map()
    const network = () => new Response('x')

    const before = worker('d1', stores, network, 'build1')
    await before.activate()
    await before.get('/')
    await before.get('/monster-stats.json')

    const after = worker('d2', stores, network, 'build1')
    await after.activate()
    expect(stores.has('poe2-data-d1')).toBe(false)
    expect(stores.has('poe2-shell-build1')).toBe(true)
  })

  it('caches the open pages and their chunks from the new build before it activates', async () => {
    // The open pages were loaded through the previous worker, whose shell cache
    // activate deletes. Without this, an offline reload straight after an
    // update finds an empty shell cache.
    const stores: Stores = new Map()
    const html =
      '<link rel="preload" href="/_next/static/media/f.woff2"><link href="/_next/static/chunks/a.css"><script src="/_next/static/chunks/b.js"></script>'
    const network = (url: string) => new Response(url.endsWith('/') ? html : `body of ${new URL(url).pathname}`)

    const w = worker('d1', stores, network, 'build2', [`${ORIGIN}/checklist/#tips`, 'https://other.example/'])
    await w.install()
    const shell = stores.get('poe2-shell-build2')!
    expect([...shell.keys()].sort()).toEqual([
      `${ORIGIN}/`,
      `${ORIGIN}/_next/static/chunks/a.css`,
      `${ORIGIN}/_next/static/chunks/b.js`,
      `${ORIGIN}/_next/static/media/f.woff2`,
      `${ORIGIN}/checklist/`,
      // install metadata, so the manifest and icons survive an update
      `${ORIGIN}/icon-192.png`,
      `${ORIGIN}/icon.svg`,
      `${ORIGIN}/manifest.webmanifest`,
      `${ORIGIN}/offline/`,
    ])
  })

  it('does not store the noModule polyfill, which no browser that runs a service worker loads', async () => {
    const stores: Stores = new Map()
    const html = '<script src="/_next/static/chunks/app.js" async=""></script><script src="/_next/static/chunks/old.js" noModule=""></script>'
    const w = worker('v', stores, (url) => new Response(url === `${ORIGIN}/` ? html : 'x'), 'b1')
    await w.install()
    const cached = [...stores.get('poe2-shell-b1')!.keys()]
    expect(cached).toContain(`${ORIGIN}/_next/static/chunks/app.js`)
    expect(cached).not.toContain(`${ORIGIN}/_next/static/chunks/old.js`)
  })

  it('still installs when the shell cannot be fetched', async () => {
    const stores: Stores = new Map()
    const w = worker('d1', stores, () => Response.error(), 'build2', [`${ORIGIN}/`])
    await expect(w.install()).resolves.toBeUndefined()
  })

  it('answers from the network when Cache Storage itself fails', async () => {
    // Chrome throws "UnknownError" from caches.open on a damaged profile; every page and data request must still load.
    class BrokenStores extends Map<string, Map<string, Response>> {
      override has(): boolean {
        throw new Error('UnknownError')
      }
    }
    const w = worker('d1', new BrokenStores(), (url) => new Response(`net ${new URL(url).pathname}`), 'build1')
    await w.activate()
    expect(await w.get('/')).toBe('net /')
    expect(await w.get('/passive-tree.json')).toBe('net /passive-tree.json')
  })

  it('prunes an old cache the previous worker recreated after activation', async () => {
    const stores: Stores = new Map()
    const network = () => new Response('x')
    const w = worker('d1', stores, network, 'build2')
    await w.activate()
    // The previous worker was still answering the page's requests and wrote one more entry.
    stores.set('poe2-shell-build1', new Map())
    await w.get('/')
    await new Promise((r) => setTimeout(r, 0))
    expect(stores.has('poe2-shell-build1')).toBe(false)
    expect(stores.has('poe2-shell-build2')).toBe(true)
  })

  it('leaves caches that are not its own alone', async () => {
    const stores: Stores = new Map([['other-app', new Map()]])
    await worker('d1', stores, () => new Response(''), 'build1').activate()
    expect(stores.has('other-app')).toBe(true)
  })

  it('leaves character requests and other sites to the network', async () => {
    const w = worker('a', new Map(), () => new Response(''))
    expect(w.answers(`${ORIGIN}/api/character?account=x`)).toBe(false)
    expect(w.answers('https://poe.ninja/poe2/api/profile')).toBe(false)
    expect(w.answers('https://fonts.example/font.woff2')).toBe(false)
    expect(w.answers(`${ORIGIN}/passive-tree.json`)).toBe(true)
  })

  // F4: offline, an unsaved page used to open with Home's HTML under its own address.
  describe('a page that is not saved, offline', () => {
    const OFFLINE_HTML = readFileSync(resolve(__dirname, '../public/offline/index.html'), 'utf8')
    const pages: Record<string, string> = {
      '/': '<title>PoE2 Endgame Companion</title>home page',
      '/checklist/': '<title>Endgame Checklist — PoE2 Endgame Companion</title>checklist page',
      '/offline/': OFFLINE_HTML,
    }

    async function savedThenOffline(open: string[]) {
      const stores: Stores = new Map()
      let online = true
      const network = (url: string) => {
        if (!online) throw new TypeError('Failed to fetch')
        return new Response(pages[new URL(url).pathname] ?? 'other')
      }
      const w = worker('d1', stores, network, 'build1', open.map((p) => `${ORIGIN}${p}`))
      await w.install()
      online = false
      return w
    }

    it('gets the offline page with links to the saved pages, not Home', async () => {
      const w = await savedThenOffline(['/checklist/'])
      const html = await w.get('/atlas/', { mode: 'navigate' })
      expect(html).not.toContain('home page')
      expect(html).toContain("You're offline")
      expect(html).toContain('<li><a href="https://example.test/">Home</a></li>')
      expect(html).toContain('<li><a href="https://example.test/checklist/">Endgame Checklist</a></li>')
      expect(html).not.toContain('href="https://example.test/offline/"')
      expect(html).not.toContain('<!-- cached-pages -->')
    })

    it('still opens a saved page from the cache', async () => {
      const w = await savedThenOffline(['/checklist/'])
      expect(await w.get('/checklist/', { mode: 'navigate' })).toContain('checklist page')
    })

    it('answers with a plain notice when even the offline page is not cached', async () => {
      const w = worker('d1', new Map(), () => {
        throw new TypeError('Failed to fetch')
      }, 'build1')
      expect(await w.get('/atlas/', { mode: 'navigate' })).toContain("this page isn't saved on this device")
    })

    it('a request that is not a navigation still fails offline', async () => {
      const w = await savedThenOffline([])
      await expect(w.get('/atlas/data.txt')).rejects.toThrow()
    })

    it('uses only token colours, since it cannot load the site CSS', () => {
      const tokens = readFileSync(resolve(__dirname, '../src/app/tokens.css'), 'utf8').toLowerCase()
      const hexes = OFFLINE_HTML.match(/#[0-9a-f]{3,8}\b/gi) ?? []
      expect(hexes.length).toBeGreaterThan(0)
      for (const hex of hexes) expect(tokens, hex).toContain(hex.toLowerCase())
      expect(OFFLINE_HTML).not.toMatch(/<script\b/i)
    })
  })
})
