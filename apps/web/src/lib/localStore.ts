'use client'

import { useSyncExternalStore } from 'react'
import { keepUnreadable, reportSaveFailure } from './saveGuard'

/**
 * A small localStorage-backed store under its own key, for state that is not
 * checklist/Atlas progress. Keeping it out of the main saved-progress blob
 * means that blob's shape — and the keys a web test pins — never has to change
 * for it, and a bad write here cannot take progress down with it.
 *
 * Reads are lazy and cached; every read and write is best-effort, because
 * storage can be missing or throw (private mode, blocked site data).
 */
interface LocalStore<T> {
  get: () => T
  /** False when the browser did not keep the change. */
  set: (update: (prev: T) => T) => boolean
  subscribe: (listener: () => void) => () => void
  server: () => T
}

export function createLocalStore<T>(key: string, fallback: T, accept: (v: unknown) => boolean): LocalStore<T> {
  let cache = fallback
  let loaded = false
  // Set when unreadable data could not be copied aside, so nothing may replace it.
  let locked = false
  const listeners = new Set<() => void>()

  const get = () => {
    if (typeof window === 'undefined') return fallback
    if (!loaded) {
      loaded = true
      let raw: string | null = null
      try {
        raw = window.localStorage.getItem(key)
        const parsed: unknown = raw ? JSON.parse(raw) : null
        if (parsed !== null && accept(parsed)) cache = parsed as T
        else if (raw) locked = !keepUnreadable(key, raw)
      } catch {
        // Unreadable or corrupt: start empty.
        if (raw) locked = !keepUnreadable(key, raw)
      }
    }
    return cache
  }

  return {
    get,
    set(update) {
      const prev = get()
      const next = update(prev)
      if (next === prev) return true
      cache = next
      let saved = false
      if (!locked) {
        try {
          window.localStorage.setItem(key, JSON.stringify(next))
          saved = true
        } catch {
          reportSaveFailure()
        }
      }
      listeners.forEach((l) => l())
      return saved
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    server: () => fallback,
  }
}

export function useLocalStore<T>(store: LocalStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.server)
}
