'use client'

import type { BuilderState } from '@poe2/core'
import { createLocalStore, useLocalStore } from './localStore'

/**
 * The last item-builder plan per slot, kept on this device. Each plan carries a signature of the item that was
 * equipped when it was made: when the slot's item is a different one (a new character, a new drop), the plan is
 * for something else and the builder opens on the equipped item instead.
 */
export interface SavedPlan {
  signature: string
  state: BuilderState
}

type Plans = Record<string, SavedPlan>

const isPlans = (v: unknown): boolean => typeof v === 'object' && v !== null && !Array.isArray(v)

export const itemBuilderStore = createLocalStore<Plans>('poe2c.itemBuilder.v1', {}, isPlans)

export const useItemBuilderPlans = (): Plans => useLocalStore(itemBuilderStore)

/** The equipped item as the plan's signature: name, base and item level. */
export const planSignature = (item: { name: string; baseType: string; itemLevel: number | null } | null): string =>
  item ? `${item.name}|${item.baseType}|${item.itemLevel ?? ''}` : 'empty'

/** A saved state read back from storage, or null when it is not the shape this build writes. */
export function readPlan(plans: Plans, slotId: number, signature: string): BuilderState | null {
  const p = plans[String(slotId)]
  if (!p || p.signature !== signature) return null
  const s = p.state as Partial<BuilderState> | undefined
  if (!s || typeof s.base !== 'string' || !Array.isArray(s.lines) || (s.mode !== 'next' && s.mode !== 'best')) return null
  if (![0, 25, 50, 75, 100].includes(s.defence as number) || typeof s.fillResistances !== 'boolean') return null
  if (!s.lines.every((l) => l === null || typeof l === 'string')) return null
  return s as BuilderState
}

export function savePlan(slotId: number, signature: string, state: BuilderState) {
  itemBuilderStore.set((prev) => ({ ...prev, [String(slotId)]: { signature, state } }))
}
