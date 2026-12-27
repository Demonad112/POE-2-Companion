'use client'

/**
 * Batch 2.4 on the site: the gear axis with the per-slot table and stat
 * swaps, and each resistance's over-cap shared across items. Default text is action first, one
 * reason; the method and the long reasons sit behind Pro detail.
 */

import type { GearReview, SlotScore, StatSwap } from '@poe2/core'
import { ProOnly } from '@/components/shared/ProToggle'
import { Tag } from '@/components/ui'
import { RetryButton } from '@/components/shared/DataFailures'

const GRADE_TONE: Record<string, 'good' | 'accent' | 'warn' | 'danger' | 'default'> = {
  S: 'good', A: 'good', B: 'accent', C: 'warn', D: 'danger',
}

function Letter({ letter, label }: { letter: string; label: string }) {
  return (
    <span
      aria-label={`${label} ${letter}`}
      data-axis-letter
      className="grid h-9 min-w-9 shrink-0 place-items-center border border-accent/50 bg-accent-soft px-1.5 font-heading text-lg font-bold text-accent"
    >
      {letter}
    </span>
  )
}

/**
 * The line under the gear grade. A line can be wasted with no stat to swap it for, so "no wasted lines" checks both.
 * `clear`: the build's next step is "Nothing urgent", so the card doesn't name an upgrade either (C10).
 */
export function gearVerdict({ swaps, report }: Pick<GearReview, 'swaps' | 'report'>, clear = false): string {
  if (swaps.length) return 'Fix the lines below first: each one is doing nothing for your build.'
  const wasted = report.slots.some((s) => s.wasted.length > 0)
  return `${wasted ? 'No line has a clearly better swap.' : 'No wasted lines.'} ${clear ? 'Nothing on your gear needs changing now.' : 'Upgrade the lowest-graded slot next.'}`
}

function slotGrade(s: SlotScore) {
  if (s.grade === null) return <Tag>not graded</Tag>
  return <Tag tone={GRADE_TONE[s.grade]}>{`${s.grade} · ${Math.round(s.score!)}`}</Tag>
}

function SwapItem({ swap }: { swap: StatSwap }) {
  const others = swap.candidates.slice(1)
  return (
    <li className="border-b border-line/60 py-2 last:border-b-0" data-swap={swap.slotLabel}>
      <p className="text-sm leading-relaxed text-ink">{swap.sentence}</p>
      {others.length ? (
        <p className="mt-0.5 text-xs leading-relaxed text-ink-dim">
          Also good: {others.map((c) => c.text ?? c.modId).join('; ')}.
        </p>
      ) : null}
      <ProOnly>
        <p className="mt-0.5 text-xs leading-relaxed text-ink-mute">
          {swap.cost} {swap.candidates.map((c) => `${c.affix ?? c.modId} (tier ${c.tier}): ${c.reason}`).join(' ')}
        </p>
      </ProOnly>
    </li>
  )
}

/** Gear tab: the gear grade, each slot's grade or why it has none, and the stat swaps (biggest waste first). */
export function GearReviewCard({ review, ready, failed, clear = false }: { review: GearReview | null; ready: boolean; failed: 'item data' | 'gem data' | null; clear?: boolean }) {
  if (failed) {
    return (
      <section data-surface="data" className="card flex flex-wrap items-center gap-3 p-4 sm:p-5" data-gear-review="failed">
        <p className="text-sm text-ink">Not graded, couldn&apos;t load {failed}.</p>
        <RetryButton />
      </section>
    )
  }
  if (!review || !ready) {
    return (
      <section data-surface="data" className="card p-4 sm:p-5" aria-busy="true" data-gear-review="loading">
        <p className="text-sm text-ink-dim">Grading your items…</p>
      </section>
    )
  }
  const { axis, report, swaps } = review
  return (
    <section id="gear-review" aria-labelledby="gear-review-title" data-surface="data" className="card p-4 sm:p-5" data-gear-review="ready">
      <div className="flex items-center gap-3">
        <Letter letter={axis.grade ?? '—'} label="Gear grade" />
        <h3 id="gear-review-title" className="h3">
          Gear grade
        </h3>
      </div>
      <p className="mt-2 text-sm text-ink">
        {gearVerdict(review, clear)}
      </p>
      <ProOnly>
        <p className="mt-1 text-xs leading-relaxed text-ink-mute">
          {report.basis} Graded {axis.graded} of {axis.total} slots; the gear grade is their average ({axis.score ?? '—'}). {report.profile.reasons.join(' ')}
        </p>
      </ProOnly>

      <ul className="mt-3" aria-label="Item grades">
        {report.slots.map((s) => (
          <li key={s.slotId} className="flex items-start justify-between gap-3 border-b border-line/60 py-1.5 last:border-b-0" data-slot-grade={s.slotLabel}>
            <div className="min-w-0">
              <div className="text-sm text-ink">
                {s.slotLabel} <span className="text-ink-mute">· {s.name}</span>
              </div>
              {s.missing ? <p className="text-xs leading-relaxed text-ink-mute">{s.missing}</p> : null}
            </div>
            {slotGrade(s)}
          </li>
        ))}
      </ul>

      {swaps.length ? (
        <>
          <h4 className="mt-4 label-metric">Swap these lines</h4>
          <ul className="mt-1" aria-label="Stat swaps">
            {swaps.map((s) => (
              <SwapItem key={`${s.slotId}-${s.line.modId}`} swap={s} />
            ))}
          </ul>
        </>
      ) : null}
    </section>
  )
}

/** Sheet tab: each resistance's over-cap, split across the item lines that spend it. */
export function OverCapShares({ review }: { review: GearReview | null }) {
  if (!review || !review.overCap.length) return null
  return (
    <section id="sheet-over-cap" aria-labelledby="sheet-over-cap-title" data-surface="data" className="card p-4 sm:p-5">
      <h3 id="sheet-over-cap-title" className="text-sm font-semibold text-ink">
        Resistance over the cap
      </h3>
      <p className="mt-1 text-xs text-ink-dim">Move some of this into other stats. Each point is counted once, biggest line first.</p>
      <ul className="mt-2">
        {review.overCap.map((o) => (
          <li key={o.type} className="border-b border-line/60 py-1.5 text-sm text-ink last:border-b-0" data-over-cap={o.type} data-outline-field data-provenance="derived">
            {o.sentence}
          </li>
        ))}
      </ul>
    </section>
  )
}
