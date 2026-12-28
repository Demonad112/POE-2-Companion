'use client'

import { useMemo } from 'react'
import { nextSteps, weakestAxis, type Analysis, type DamageAxis, type DefenceAxis, type GearReview } from '@poe2/core'
import { useSay } from '@/lib/characterSlot'
import { damageLever, damageLeverCost, stepFindings } from '@/components/character/topFixesData'

/** The Overview's Next 3 steps. The Gear tab reads the same list, so it never asks for an upgrade the steps call not urgent (C10). */
export function useNextSteps({
  analysis: a,
  defAxis,
  review,
  ready,
  damage,
  gearFailed,
  damageFailed,
}: {
  analysis: Analysis
  defAxis: DefenceAxis
  review: GearReview | null
  ready: boolean
  damage: DamageAxis | null
  gearFailed: boolean
  damageFailed: boolean
}) {
  const say = useSay()
  return useMemo(
    () =>
      nextSteps({
        defence: defAxis,
        swaps: ready ? (review?.swaps ?? []) : [],
        damage,
        damageLever: damageLever(a.recommendations),
        damageLeverCost: damageLeverCost(a.recommendations),
        findings: stepFindings(a.recommendations),
        unchecked: [...(gearFailed ? ['gear' as const] : []), ...(damageFailed ? ['damage' as const] : [])],
        // C3: step 1 is the verdict's own fix, so the headline and the steps don't name two different firsts.
        lead: weakestAxis({ defence: defAxis, defense: a.defense, gear: ready ? review : null, damage, level: a.identity.level }),
      }).map((s) => ({ ...s, text: say(s.text) })),
    [a, defAxis, review, ready, damage, gearFailed, damageFailed, say],
  )
}
