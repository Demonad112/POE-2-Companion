/**
 * The one fix a player chose to check, per named character (F1). Its own record, so the saved-progress blob and history
 * keep their shape. Loaded only with the fix check itself.
 */
import type { FixCheck } from '@poe2/core'
import { createLocalStore } from './localStore'

export type SavedFix = FixCheck & { key: string }

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

const acceptFixes = (v: unknown): v is SavedFix[] =>
  Array.isArray(v) &&
  v.every(
    (f) =>
      typeof f?.key === 'string' &&
      typeof f.importId === 'string' &&
      ['fire', 'cold', 'lightning'].includes(f.element) &&
      num(f.from?.value) &&
      num(f.from.max) &&
      (f.from.largestHit === null || num(f.from.largestHit)),
  )

export const fixChecks = createLocalStore<SavedFix[]>('poe2-endgame-companion:fix-checks:v1', [], acceptFixes)

/** Replaces the character's check; null removes it. */
export function setFix(key: string, check: FixCheck | null): void {
  fixChecks.set((prev) => [...prev.filter((f) => f.key !== key), ...(check ? [{ ...check, key }] : [])])
}

/**
 * What tells one import from the next: a short FNV-1a hash of its code, else poe.ninja's update time. Empty when there
 * is neither, and then no check is offered.
 */
export function importIdOf(code: string | null | undefined, updatedUtc: string | null | undefined): string {
  if (!code) return updatedUtc ?? ''
  let h = 0x811c9dc5
  for (let i = 0; i < code.length; i++) h = Math.imul(h ^ code.charCodeAt(i), 0x01000193)
  return `${code.length}-${(h >>> 0).toString(36)}`
}
