'use client'

/**
 * Data files that failed to load, so the page can say which and offer one retry. Each reader that failed registers
 * itself; retrying asks only those to load again, so what already loaded is left alone.
 */

import { useEffect, useState, useSyncExternalStore } from 'react'

const readers = new Map<symbol, { label: string; retry: () => void }>()
const listeners = new Set<() => void>()
const NONE: readonly string[] = []
let labels: readonly string[] = NONE

function changed() {
  labels = [...new Set([...readers.values()].map((r) => r.label))]
  listeners.forEach((l) => l())
}

export const dataFailures = {
  /** Registers one failed reader; returns the call that withdraws it. */
  report(label: string, retry: () => void): () => void {
    const key = Symbol(label)
    readers.set(key, { label, retry })
    changed()
    return () => {
      readers.delete(key)
      changed()
    }
  },
  retry(): void {
    ;[...readers.values()].forEach((r) => r.retry())
  },
  get: (): readonly string[] => labels,
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  },
}

export const useDataFailures = (): readonly string[] => useSyncExternalStore(dataFailures.subscribe, dataFailures.get, () => NONE)

/** Reports `label` while `failed`. The returned count goes up on each retry: put it in the load effect's deps. */
export function useRetryableLoad(label: string, failed: boolean): number {
  const [attempt, setAttempt] = useState(0)
  useEffect(() => (failed ? dataFailures.report(label, () => setAttempt((n) => n + 1)) : undefined), [label, failed])
  return attempt
}
