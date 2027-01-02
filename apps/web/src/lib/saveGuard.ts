/**
 * What happens when saving goes wrong, for the two stores that keep the player's data (./storage.ts, ./localStore.ts).
 * A refused save raises one flag for the whole page; unreadable or damaged data is copied aside before anything replaces it.
 */

let failed = false
const listeners = new Set<() => void>()

export const saveFailed = (): boolean => failed

export function subscribeSaveFailed(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function reportSaveFailure(): void {
  if (failed) return
  failed = true
  // A store's first read runs while React renders, where listeners may not set state.
  queueMicrotask(() => listeners.forEach((l) => l()))
}

/**
 * Copies `raw` to `<key>:unreadable` unless a copy is already there, which is never overwritten. False when the browser
 * refused, and then `key` must be left as it is: it is the only copy.
 */
export function keepUnreadable(key: string, raw: string, storage?: Storage): boolean {
  const copy = `${key}:unreadable`
  try {
    const target = storage ?? window.localStorage
    if (target.getItem(copy) === null) target.setItem(copy, raw)
    return true
  } catch {
    reportSaveFailure()
    return false
  }
}
