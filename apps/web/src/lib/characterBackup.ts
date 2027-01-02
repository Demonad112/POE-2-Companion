/**
 * Saved characters (history and recents) in their own opt-in file (F2). The progress export keeps its scope and format.
 * A file is checked whole before anything is written, and restoring only adds: a row already here is never replaced or
 * removed.
 */
import { MAX_SNAPSHOTS, migrateSnapshots, parseProfileUrl, type CharacterSnapshot } from '@poe2/core'
import { EXPORT_APP } from './progressTransfer'
import { MAX_RECENT, recentCharacters, type RecentCharacter } from './recentCharacters'
import type { setPersistedState } from './storage'

const KIND = 'characters'
export const MAX_BACKUP_BYTES = 5_000_000
const MAX_ROWS = 10_000
const MAX_CODE = 500_000

export interface CharacterData {
  snapshots: CharacterSnapshot[]
  recent: RecentCharacter[]
}

export function buildCharacterBackup(data: CharacterData, now: Date = new Date()) {
  return { app: EXPORT_APP, kind: KIND, version: 1, exportedAt: now.toISOString(), data }
}

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const text = (v: unknown, max = 400): v is string => typeof v === 'string' && v.length <= max
const optional = (v: unknown, ok: (v: unknown) => boolean) => v === undefined || ok(v)
const orNull = (ok: (v: unknown) => boolean) => (v: unknown) => v === null || ok(v)

const recentRow = (r: unknown): boolean =>
  isRecord(r) &&
  text(r.url, 2000) &&
  // The import box takes a profile link with or without its scheme, so a saved one may have neither.
  (r.url === '' || parseProfileUrl(r.url) !== null) &&
  text(r.key) &&
  text(r.name) &&
  text(r.at) &&
  orNull(text)(r.className) &&
  orNull(Number.isFinite)(r.level) &&
  optional(r.grade, orNull(text)) &&
  optional(r.code, (c) => text(c, MAX_CODE)) &&
  optional(r.ninjaCode, (c) => text(c, MAX_CODE)) &&
  optional(r.box, (b) => b === 'ninja' || b === 'pob') &&
  optional(r.config, (c) => c === 'ninja' || c === 'own' || c === 'none') &&
  optional(r.topFix, orNull((t) => isRecord(t) && text(t.title, 2000) && text(t.tab)))

const snapshotRow = (s: CharacterSnapshot): boolean =>
  text(s.key) && text(s.at) && optional(s.gameVersion, orNull(text))

export type BackupParse = { ok: true; data: CharacterData } | { ok: false; error: string }

export function parseCharacterBackup(file: string): BackupParse {
  const no = (error: string): BackupParse => ({ ok: false, error })
  if (file.length > MAX_BACKUP_BYTES) return no('File is too large to be a character backup.')
  let raw: unknown
  try {
    raw = JSON.parse(file)
  } catch {
    return no('File is not valid JSON.')
  }
  if (!isRecord(raw) || raw.app !== EXPORT_APP || raw.kind !== KIND) return no('This is not a character backup from this site.')
  if (raw.version !== 1) return no(`Unsupported file version (${String(raw.version)}).`)
  const d = raw.data
  if (!isRecord(d) || !Array.isArray(d.snapshots) || !Array.isArray(d.recent) || d.snapshots.length > MAX_ROWS || d.recent.length > MAX_ROWS)
    return no('The saved characters in this file are missing or invalid.')
  const { snapshots, dropped } = migrateSnapshots(d.snapshots)
  if (dropped || !snapshots.every(snapshotRow)) return no('A history row in this file is invalid.')
  if (!d.recent.every(recentRow)) return no('A recent character in this file is invalid.')
  return { ok: true, data: { snapshots, recent: d.recent as RecentCharacter[] } }
}

const newestFirst = (a: { at: string }, b: { at: string }) => b.at.localeCompare(a.at)

/** `added` is what the file brings; `full` counts rows of the file left out because that list has no room. */
export function mergeSnapshots(own: CharacterSnapshot[], file: CharacterSnapshot[]) {
  const have = new Set(own.map((s) => `${s.key} ${s.at}`))
  const count = new Map<string, number>()
  for (const s of own) count.set(s.key, (count.get(s.key) ?? 0) + 1)
  const added: CharacterSnapshot[] = []
  let full = 0
  for (const s of [...file].sort(newestFirst)) {
    const id = `${s.key} ${s.at}`
    if (have.has(id)) continue
    have.add(id)
    const n = count.get(s.key) ?? 0
    if (n >= MAX_SNAPSHOTS) full++
    else {
      count.set(s.key, n + 1)
      added.push(s)
    }
  }
  // Oldest first within a character, which is the order history is read in.
  const rows = added.length ? [...own, ...added].sort((a, b) => a.at.localeCompare(b.at)) : own
  return { rows, added: added.length, full }
}

export function mergeRecent(own: RecentCharacter[], file: RecentCharacter[]) {
  const taken = [...own]
  const added: RecentCharacter[] = []
  let full = 0
  for (const r of [...file].sort(newestFirst)) {
    if (taken.some((x) => x.key === r.key || (r.url && x.url === r.url))) continue
    if (taken.length >= MAX_RECENT) full++
    else {
      taken.push(r)
      added.push(r)
    }
  }
  return { rows: added.length ? taken.sort(newestFirst) : own, added: added.length, full }
}

/** History first: when it is refused, nothing else is written. */
export async function restoreCharacters(commit: typeof setPersistedState, data: CharacterData): Promise<string | null> {
  const result = await commit((prev) => {
    const { rows } = mergeSnapshots(prev.character.snapshots, data.snapshots)
    return rows === prev.character.snapshots ? prev : { ...prev, character: { ...prev.character, snapshots: rows } }
  })
  if (!result.ok) return 'The browser refused to save the restore. Your saved characters are unchanged.'
  const before = recentCharacters.get()
  const saved = recentCharacters.set((prev) => mergeRecent(prev, data.recent).rows)
  // The store keeps a refused change for the session: take it back, so the screen shows what is really saved.
  if (!saved) recentCharacters.set(() => before)
  return saved ? null : 'History was restored, but the browser refused to save the recent characters list.'
}
