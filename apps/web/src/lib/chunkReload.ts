const KEY = 'poe2-chunk-reload'

/**
 * A page left open across a deploy asks for script and stylesheet chunks the new build replaced. Next's Turbopack
 * runtime throws a `ChunkLoadError` for both, and a reload gets the new page.
 *
 * Reloads at most once per build in a tab: each build's reload is remembered in `sessionStorage`, and without a guard
 * that is known to be saved it doesn't reload at all, so it can't loop. Returns whether the page is reloading.
 */
export function reloadForMissingChunk(error: Error): boolean {
  if (error.name !== 'ChunkLoadError') return false
  const key = `${KEY}:${process.env.NEXT_PUBLIC_BUILD_ID ?? ''}`
  try {
    const store = window.sessionStorage
    if (store.getItem(key)) return false
    store.setItem(key, '1')
    if (!store.getItem(key)) return false
  } catch {
    return false
  }
  window.location.reload()
  return true
}
