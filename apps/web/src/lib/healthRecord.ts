/** What each character's health checks last read, so a star can flare once when a new import fixes it. */

import type { HealthRecord } from '@poe2/core'
import { createLocalStore } from './localStore'

export const HEALTH_KEY = 'poe2-constellation'
/** Characters remembered; the least recently looked at drops off. */
const MAX_CHARACTERS = 20

export interface HealthStore {
  v: 1
  records: [key: string, record: HealthRecord][]
}

export const healthStore = createLocalStore<HealthStore>(HEALTH_KEY, { v: 1, records: [] }, (v) => {
  const s = v as HealthStore
  return !!s && s.v === 1 && Array.isArray(s.records) && s.records.every((r) => Array.isArray(r) && !!r[1]?.known)
})

export const recordFor = (key: string): HealthRecord | null => healthStore.get().records.find((r) => r[0] === key)?.[1] ?? null

export function saveRecord(key: string, record: HealthRecord) {
  healthStore.set((s) => ({ v: 1, records: [[key, record] as HealthStore['records'][number], ...s.records.filter((r) => r[0] !== key)].slice(0, MAX_CHARACTERS) }))
}
