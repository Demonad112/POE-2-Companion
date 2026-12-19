'use client'

import { createLocalStore, useLocalStore } from './localStore'

/**
 * Guide detail level, site-wide. Basic (the default) is the next action plus one line of why; Pro adds the
 * mechanics, numbers and edge cases. Its own key, so the saved-progress blob is untouched.
 *
 * The server snapshot is always Basic, so the static export and the first client render agree (no hydration
 * mismatch); a stored Pro choice applies right after hydration.
 */
export type DetailMode = 'basic' | 'pro'

/** A guide text in both modes. `pro` is optional: without it, Pro mode shows the Basic text. */
export interface DetailText {
  basic: string
  pro?: string
}

export const DETAIL_KEY = 'poe2-endgame-companion:detail:v1'
export const DEFAULT_DETAIL: DetailMode = 'basic'

export const acceptDetail = (v: unknown): boolean =>
  typeof v === 'object' && v !== null && ((v as { mode?: unknown }).mode === 'basic' || (v as { mode?: unknown }).mode === 'pro')

export const detailMode = createLocalStore<{ mode: DetailMode }>(DETAIL_KEY, { mode: DEFAULT_DETAIL }, acceptDetail)

export function setDetailMode(mode: DetailMode): void {
  detailMode.set((prev) => (prev.mode === mode ? prev : { mode }))
}

export function useDetailMode(): DetailMode {
  return useLocalStore(detailMode).mode
}

/** The text to show for `mode`: Pro falls back to Basic when a row has no Pro text. */
export function pickDetail(text: DetailText, mode: DetailMode): string {
  return mode === 'pro' && text.pro ? text.pro : text.basic
}
