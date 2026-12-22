'use client'

import { useMemo } from 'react'
import { gearReview, type Analysis, type GearReview } from '@poe2/core'
import type { ModTiersState } from './useModTiers'
import type { SupportCatalogState } from './useSupportCatalog'

/**
 * The Batch 2 gear review (per-slot score, swaps, shared over-cap), once the mod tiers are in. The main skill's tags
 * come from the support catalogue; without them the profile has no offence side, so `ready` is false and the gear
 * axis is not shown. `failed` names the data that did not load. The review is still returned without the catalogue:
 * the over-cap shares don't depend on it.
 */
export function useGearReview(
  analysis: Analysis,
  tiersState: ModTiersState,
  catalogState: SupportCatalogState,
): { review: GearReview | null; ready: boolean; failed: 'item data' | 'gem data' | null } {
  const tiers = tiersState.status === 'ready' ? tiersState.base : null
  const catalog = catalogState.status === 'ready' ? catalogState.catalog : null
  const skill = analysis.dps.primary?.name ?? null
  const failed = tiersState.status === 'error' ? 'item data' : catalogState.status === 'error' ? 'gem data' : null
  return useMemo(() => {
    if (!tiers) return { review: null, ready: false, failed }
    const skillTypes = catalog && skill ? catalog.activeTypes(skill) : null
    return { review: gearReview({ analysis, tiers, skillTypes }), ready: catalog !== null, failed }
  }, [analysis, tiers, catalog, skill, failed])
}
