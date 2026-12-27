'use client'

import { useMemo } from 'react'
import { useGearReview } from '@/lib/useGearReview'
import { GearReviewCard } from '../AxisReview'
import { SpareToTradeCard } from '../OverviewCards'
import { GearTargets } from '../GearTargets'
import { InactiveBondedNote } from '../FreshnessLine'
import { Panel } from './Panel'
import type { PanelProps } from './types'
import type { DamageAxis, DefenceAxis } from '@poe2/core'
import { useNextSteps } from '@/lib/useNextSteps'

export default function GearTab({
  analysis: a,
  tiersState,
  catalogState,
  pobCode,
  defAxis,
  damage,
  damageReady,
  damageFailed,
}: PanelProps & { defAxis: DefenceAxis; damage: DamageAxis | null; damageReady: boolean; damageFailed: boolean }) {
  const { review, ready, failed } = useGearReview(a, tiersState, catalogState)
  const steps = useNextSteps({ analysis: a, defAxis, review, ready, damage, gearFailed: !!failed, damageFailed })
  // Only once damage is in: before that the steps can read "Nothing urgent" for want of a damage step.
  const clear = ready && damageReady && steps[0]?.area === 'clear'
  const slotScores = useMemo(() => (ready && review ? new Map(review.report.slots.map((s) => [s.slotId, s.score])) : undefined), [ready, review])
  return (
    <Panel id="gear" title="Gear">
      <GearReviewCard review={review} ready={ready} failed={failed} clear={clear} />
      <SpareToTradeCard analysis={a} />
      <InactiveBondedNote analysis={a} />
      <GearTargets
        analysis={a}
        items={a.items}
        defense={a.defense}
        attribution={a.attribution}
        state={tiersState}
        league={a.identity.league}
        pobCode={pobCode ?? null}
        slotScores={slotScores}
        swaps={ready ? review?.swaps : undefined}
      />
    </Panel>
  )
}
