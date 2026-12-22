'use client'

import { useEffect, useState } from 'react'
import { dataUrl } from '@/lib/basePath'
import { useRetryableLoad } from '@/lib/dataFailures'

const cache = new Map<string, Promise<unknown>>()

/** Fetch one generated data file once per page load (shared between callers). Null until it arrives or if it fails. */
export function loadDataFile<T>(name: string): Promise<T> {
  let p = cache.get(name) as Promise<T> | undefined
  if (!p) {
    p = fetch(dataUrl(name)).then((r) => {
      if (!r.ok) throw new Error(`${name} returned ${r.status}`)
      return r.json() as Promise<T>
    })
    p.catch(() => cache.delete(name))
    cache.set(name, p)
  }
  return p
}

/** What the failed-to-load line calls each file. */
const LABELS: Readonly<Record<string, string>> = {
  'bases.json': 'item base data',
  'skill-levels.json': 'gem level data',
  'monster-stats.json': 'monster data',
  'soul-cores.json': 'Soul Core data',
}

export function useDataFileState<T>(name: string, enabled = true): { data: T | null; failed: boolean } {
  const [data, setData] = useState<T | null>(null)
  const [failed, setFailed] = useState(false)
  const attempt = useRetryableLoad(LABELS[name] ?? name, enabled && failed)
  useEffect(() => {
    if (!enabled) return
    let live = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a retry starts from "not failed"
    setFailed(false)
    loadDataFile<T>(name).then(
      (d) => live && setData(d),
      () => live && setFailed(true),
    )
    return () => {
      live = false
    }
  }, [name, enabled, attempt])
  return { data, failed }
}

export function useDataFile<T>(name: string, enabled = true): T | null {
  return useDataFileState<T>(name, enabled).data
}
