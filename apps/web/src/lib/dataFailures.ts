'use client'

/**
 * Data files that failed to load, so the page can say which and offer one retry. Each reader that failed registers
 * itself; retrying asks only those to load again, so what already loaded is left alone.
 */

import { useEffect, useState, useSyncExternalStore } from 'react'

type Reader = { label: string; retry: () => void }
const readers = new Set<Reader>()
const listeners = new Set<() => void>()
const NONE: readonly string[] = []
let labels: readonly string[] = NONE

function changed() {
  labels = [...new Set([...readers].map((r) => r.label))]
  listeners.forEach((l) => l())
}

/** Registers one failed reader; returns the call that withdraws it. */
export function reportFailure(label: string, retry: () => void): () => void {
  const reader = { label, retry }
  readers.add(reader)
  changed()
  return () => {
    readers.delete(reader)
    changed()
  }
}

export const retryFailures = (): void => [...readers].forEach((r) => r.retry())

export const failedLabels = (): readonly string[] => labels

export function subscribeFailures(listener: () => void): () => void {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useDataFailures = (): readonly string[] => useSyncExternalStore(subscribeFailures, failedLabels, () => NONE)

/** Reports `label` while `failed`. The returned count goes up on each retry: put it in the load effect's deps. */
export function useRetryableLoad(label: string, failed: boolean): number {
  const [attempt, setAttempt] = useState(0)
  useEffect(() => (failed ? reportFailure(label, () => setAttempt((n) => n + 1)) : undefined), [label, failed])
  return attempt
}
