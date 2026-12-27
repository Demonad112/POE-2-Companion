'use client'

import { useMemo } from 'react'
import { useGearReview } from '@/lib/useGearReview'
import { GearReviewCard } from '../AxisReview'
import { SpareToTradeCard } from '../OverviewCards'
import { GearTargets } from '../GearTargets'
import { InactiveBondedNote } from '../FreshnessLine'
import { Panel } from './Panel'
import type { PanelProps } from './types'

export default function GearTab({ analysis: a, tiersState, catalogState, pobCode }: PanelProps) {
  const { review, ready, failed } = useGearReview(a, tiersState, catalogState)
  const slotScores = useMemo(() => (ready && review ? new Map(review.report.slots.map((s) => [s.slotId, s.score])) : undefined), [ready, review])
  return (
    <Panel id="gear" title="Gear">
      <GearReviewCard review={review} ready={ready} failed={failed} />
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
      />
    </Panel>
  )
}
