'use client'

import dynamic from 'next/dynamic'
import { useSyncExternalStore } from 'react'
import Link from '@/components/shared/Link'
import { clampPercent } from '@/components/v2/Meter'
import { usePersistedState } from '@/hooks/usePersistedState'
import { homeNext, type HomeStep } from '@/lib/homeNext'
import { useLocalStore } from '@/lib/localStore'
import { recentCharacters, recentPath } from '@/lib/recentCharacters'
import { StepCompass } from './StepCompass'

/** The slot keeps the card's shape (styles/home.css), so nothing moves when it arrives. It stays empty if the card can't load. */
const NextCard = dynamic(() => import('./NextCard').catch(() => ({ default: () => null })), { ssr: false })

const noChange = () => () => {}

/**
 * Home's opening: the one thing to do next, why, and the button that takes the player to it. What it says comes from
 * `homeNext`; the steps come in as props, so the guide data stays out of the home bundle.
 */
export function NextStepPanel({ campaign, checklist }: { campaign: HomeStep[]; checklist: HomeStep[] }) {
  const { state } = usePersistedState()
  const recent = useLocalStore(recentCharacters)[0]
  const ready = useSyncExternalStore(noChange, () => true, () => false)
  const next = homeNext({
    campaign,
    checklist,
    campaignDone: state.campaign?.doneStepIds ?? [],
    checklistDone: state.checklist.completedStepIds,
    recentHref: recent && recentPath(recent),
  })
  const { progress, missed } = next
  return (
    <section className="next-step" aria-labelledby="next-step-title" data-testid="home-next" data-ready={ready || undefined}>
      {/* The button beside it is the same link by name, so this one stays out of the tab order. */}
      <Link href={next.primary.href} className="ns-art" tabIndex={-1} aria-hidden="true">
        {next.cardId ? <NextCard id={next.cardId} /> : <StepCompass />}
      </Link>
      <div className="ns-text">
        <p className="ns-eyebrow">
          {next.eyebrow}
          <span className="ns-where">{next.where}</span>
        </p>
        <h2 id="next-step-title" className="ns-title">
          {next.title}
        </h2>
        <p className="ns-why">{next.why}</p>
        {progress ? (
          <div className="ns-progress">
            <span className="meter-track" aria-hidden="true">
              <span className="meter-fill" data-tone="gold" style={{ width: `${clampPercent((progress.done / progress.total) * 100)}%` }} />
            </span>
            <span>
              {progress.label} {progress.done} / {progress.total}
            </span>
          </div>
        ) : null}
        <div className="ns-actions">
          <Link href={next.primary.href} className="btn btn-primary">
            {next.primary.label}
          </Link>
          <Link href={next.second.href} className="btn btn-quiet">
            {next.second.label}
          </Link>
        </div>
        {next.offerChecklist ? (
          <Link href="/checklist" className="ns-past">
            Past the campaign? Start the checklist
          </Link>
        ) : null}
      </div>
      {missed ? (
        <Link href={missed.href} className="ns-missed">
          <span className="ns-missed-text">
            <strong>Missed in Act {missed.act}</strong> {missed.title}
            {missed.more > 0 ? ` and ${missed.more} more` : ''}
          </span>
          <span className="ns-go">
            Go back for it <span aria-hidden="true">→</span>
          </span>
        </Link>
      ) : null}
    </section>
  )
}
