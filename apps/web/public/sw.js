/**
 * Offline support.
 *
 * The point is the data artifacts (passive tree, affix ladders, monster stats, atlas tree, bases, PoB skills, trade
 * stats), and the content-hashed /_next/static chunks: all are versioned build outputs that never change between
 * deploys. Refetching them on every visit is waste; serving them from cache
 * makes the tree and the gear panel work with no network at all.
 *
 * ## Two different caching strategies, on purpose
 *
 * **Data artifacts — cache first.** They are immutable for a given deploy, so a
 * cache hit is always correct and always faster. "For a given deploy" is
 * enforced: the data cache name carries a fingerprint of these files (VERSION
 * below), so a deploy with new data starts from an empty data cache.
 *
 * **Everything else — network first, cache as fallback.** The app shell must not
 * go stale: a user on an old cached bundle would see old analysis code against
 * new data and have no way to tell. Fresh when online, last-known when not.
 *
 * ## What is never cached
 *
 * Requests to the poe.ninja proxy. A character's stats change as they play, and
 * serving a stale sheet as if it were current is exactly the kind of quietly
 * wrong answer this project avoids. Offline means the tree and the last analysis
 * you loaded — not a stale character presented as fresh.
 *
 * ## Pages that aren't saved
 *
 * Offline, a page that isn't in the shell cache gets the offline page (public/offline/index.html, F4) at its own
 * address, with links to the pages that are saved. Never another page's content: Home's HTML under /atlas/ would
 * look like the site works while showing the wrong page.
 */

// The page registers this worker as sw.js?v=<data fingerprint>&b=<build id>
// (see next.config.ts), so either changing means a new worker. Each cache is
// keyed on what invalidates it: the shell on the build, the data on the data.
// A code-only deploy then drops the old shell but keeps the 2.7 MB of data.
const params = new URL(self.location.href).searchParams
const VERSION = params.get('v') || 'v3'
const BUILD = params.get('b') || 'b0'
const SHELL_CACHE = `poe2-shell-${BUILD}`
const DATA_CACHE = `poe2-data-${VERSION}`

/** Immutable per deploy. Cache-first. Must list every file in scripts/data-files.json (test/swDataFiles.test.ts). */
const DATA_FILES = [
  '/passive-tree.json',
  '/mod-tiers.json',
  '/mod-display.json',
  '/monster-stats.json',
  '/pob-skills.json',
  '/bases.json',
  '/trade2-stats.json',
  '/trade-map.json',
  '/atlas-tree.json',
  '/skill-levels.json',
  '/soul-cores.json',
  '/monk-gloves.json',
]

/** Content-hashed build output: the URL changes whenever the bytes do, so a hit is always right. Cache-first. */
const isHashedAsset = (url) => url.pathname.includes('/_next/static/')

/** The page an uncached navigation gets offline, cached with the shell on install. Relative to the root. */
const OFFLINE_PAGE = 'offline/'
/** Where the offline page's list of saved pages goes. */
const SAVED_PAGES_MARK = '<!-- cached-pages -->'
/** When even the offline page isn't cached (a worker that never finished installing). */
const OFFLINE_FALLBACK =
  '<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>You\'re offline</title><p>You\'re offline, and this page isn\'t saved on this device. Reconnect and reload.</p>'

/** Install metadata, cached with the shell (relative to the root, so it follows the base path). */
const INSTALL_FILES = ['manifest.webmanifest', 'icon.svg', 'icon-192.png']

const isDataRequest = (url) => DATA_FILES.some((file) => url.pathname.endsWith(file))

/** Never cached — a character sheet must not be served stale. */
const isLiveRequest = (url) =>
  /ninja-proxy|poe\.ninja/.test(url.hostname) || url.pathname.includes('/api/')

self.addEventListener('install', (event) => {
  // Do not pre-fetch the data here: 2.7 MB on first visit, before the user has
  // asked for anything, on a connection that may be metered. They are cached on
  // first real use instead. The shell of the pages already open is different:
  // see cacheOpenPages.
  event.waitUntil(
    (async () => {
      await cacheOpenPages().catch(() => {})
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await pruneOldCaches().catch(() => {})
      // Navigations start their network request while the worker boots instead of after.
      await self.registration?.navigationPreload?.enable().catch(() => {})
      await self.clients.claim()
    })(),
  )
})

/** Delete every cache of ours that is neither this build's shell nor this data version's data. */
async function pruneOldCaches() {
  const keys = await caches.keys()
  await Promise.all(
    keys
      .filter((key) => key.startsWith('poe2-') && key !== SHELL_CACHE && key !== DATA_CACHE)
      .map((key) => caches.delete(key)),
  )
}

/**
 * Cache the open pages, and the chunks and preloaded fonts their HTML
 * references, from this build.
 *
 * Those pages were loaded through the previous worker, so their shell sits in
 * the cache activate is about to delete; without this, an offline reload
 * straight after an update finds nothing. Only the open pages, the root and
 * the offline page (served for navigations that aren't saved).
 */
async function cacheOpenPages() {
  const cache = await caches.open(SHELL_CACHE)
  const root = new URL('./', self.location.href).href
  const pages = new Set([root, new URL(OFFLINE_PAGE, root).href])
  for (const client of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) {
    const url = new URL(client.url)
    if (url.origin === self.location.origin) pages.add(url.origin + url.pathname + url.search)
  }
  const assets = new Set()
  for (const page of pages) {
    // no-cache: the HTTP cache may still hold the previous build's HTML.
    const response = await fetch(page, { cache: 'no-cache' })
    if (!response.ok) continue
    const html = await response.clone().text()
    await cache.put(page, response)
    // The noModule polyfill is for browsers too old to run a service worker.
    const used = html.replace(/<script\b[^>]*\bnoModule\b[^>]*>/gi, '')
    for (const m of used.matchAll(/["']([^"']*\/_next\/static\/[^"']+\.(?:js|css|woff2))["']/g)) assets.add(new URL(m[1], page).href)
  }
  // The install metadata is fixed, so a build the browser installs from offline still finds it.
  for (const file of INSTALL_FILES) assets.add(new URL(file, root).href)
  await Promise.all(
    [...assets].map(async (asset) => {
      // One missing file must not leave the rest of the shell uncached.
      const response = await fetch(asset).catch(() => null)
      if (response?.ok) await cache.put(asset, response)
    }),
  )
}

// The previous worker can still be answering the page's requests while this one
// activates, and its next cache write recreates the cache just deleted. The first
// request this worker handles means the old one is done: prune again then.
let pruned = false

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  if (!pruned) {
    pruned = true
    event.waitUntil(pruneOldCaches().catch(() => {}))
  }

  const url = new URL(request.url)
  if (isLiveRequest(url)) return
  // Other origins are none of this worker's business.
  if (url.origin !== self.location.origin) return
  // The browser PoB engine keeps its own Cache Storage keyed by content hash (pob-worker.js); caching its ~4 MB again
  // per build here would only duplicate it.
  if (url.pathname.includes('/pob-calc/')) return

  if (isDataRequest(url)) {
    event.respondWith(cacheFirst(request, DATA_CACHE))
    return
  }

  if (isHashedAsset(url)) {
    event.respondWith(cacheFirst(request, SHELL_CACHE))
    return
  }

  event.respondWith(networkFirst(request, event))
})

// Cache Storage can fail on its own: Chrome throws "UnknownError" from caches.open
// on a damaged profile or a storage fault. The worker then answers from the
// network as if it had no cache instead of failing every request, online
// included. A cache error costs offline support, nothing more.
const openCache = (name) => caches.open(name).catch(() => null)
const lookup = async (cache, request) => (cache ? cache.match(request).catch(() => undefined) : undefined)
const store = (cache, request, response) => cache?.put(request, response).catch(() => {})

async function cacheFirst(request, name) {
  const cache = await openCache(name)
  const hit = await lookup(cache, request)
  if (hit) return hit

  const response = await fetch(request)
  // Only cache a real success. An opaque or error response cached here would
  // poison every later load with a failure that looks like data.
  if (response.ok && response.status === 200) store(cache, request, response.clone())
  return response
}

async function networkFirst(request, event) {
  const cache = await openCache(SHELL_CACHE)
  try {
    const response = (await event.preloadResponse) || (await fetch(request))
    if (response.ok && response.status === 200) store(cache, request, response.clone())
    return response
  } catch (err) {
    const hit = await lookup(cache, request)
    if (hit) return hit
    // An unsaved page gets the offline page at its own address, never another page's HTML.
    if (request.mode === 'navigate') return offlineResponse(cache)
    throw err
  }
}

async function offlineResponse(cache) {
  const root = new URL('./', self.location.href)
  const page = await lookup(cache, new URL(OFFLINE_PAGE, root).href)
  const html = page ? await page.text().catch(() => null) : null
  const body = html?.includes(SAVED_PAGES_MARK) ? html.replace(SAVED_PAGES_MARK, await savedPageLinks(cache, root)) : (html ?? OFFLINE_FALLBACK)
  return new Response(body, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}

const escapeHtml = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
/** The page's own title without the site name: "Atlas Tree Planner — PoE2 Endgame Companion" → "Atlas Tree Planner". */
const pageName = (title, root, url) => {
  const name = title?.split(' — ')[0].trim()
  if (url.pathname === root.pathname) return 'Home'
  return name || url.pathname.slice(root.pathname.length).replace(/\/$/, '')
}

/** List items linking to every page in the shell cache (pages, not chunks), Home first. */
async function savedPageLinks(cache, root) {
  const offline = new URL(OFFLINE_PAGE, root).href
  const keys = cache ? await cache.keys().catch(() => []) : []
  const pages = new Map()
  for (const key of keys) {
    const url = new URL(key.url)
    if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname) || !url.pathname.endsWith('/')) continue
    const href = url.origin + url.pathname
    if (href === offline || pages.has(href)) continue
    const hit = await lookup(cache, key)
    // Titles come from our own HTML, already entity-escaped; [^<] keeps markup out.
    const title = hit ? (await hit.text().catch(() => '')).match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] : undefined
    pages.set(href, pageName(title, root, url))
  }
  if (pages.size === 0) return '<li>None yet. Pages you open while online are saved for next time.</li>'
  return [...pages]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([href, name]) => `<li><a href="${escapeHtml(href)}">${name}</a></li>`)
    .join('')
}
