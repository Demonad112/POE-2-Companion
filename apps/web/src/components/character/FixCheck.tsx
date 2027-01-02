'use client'

/**
 * Check one resistance fix (F1): started from a resistance finding, measured on a later import under the same name. Core measures;
 * this only says it, and never claims which change caused a difference.
 */

import { checkFix, fixElementOf, snapshotKey, startFixCheck, type Analysis, type FixResult } from '@poe2/core'
import { StatusChip } from '@/components/shared/Instruments'
import { fixChecks, importIdOf, setFix } from '@/lib/fixChecks'
import { useLocalStore } from '@/lib/localStore'
import { savedToHistory } from '@/lib/useCharacterHistory'
import { fmt } from '@/components/ui'

/** `note` and `offer` sit above and below Next steps on the Overview; `card` is on Progress. */
type Props = { analysis: Analysis; code: string | null; view: 'note' | 'offer' | 'card' }

const NAME = { fire: 'Fire', cold: 'Cold', lightning: 'Lightning' } as const

export function fixVerdict(r: Pick<FixResult, 'status' | 'short'>): { label: string; tone: 'good' | 'danger' | 'muted' } {
  switch (r.status) {
    case 'closed':
      return { label: 'Gap closed', tone: 'good' }
    case 'closer':
      return { label: `Closer: ${r.short}% short`, tone: 'muted' }
    case 'unchanged':
      return { label: `Unchanged: ${r.short}% short`, tone: 'danger' }
    case 'worse':
      return { label: `Lower: ${r.short}% short`, tone: 'danger' }
    case 'unknown':
      return { label: 'Unknown: not read', tone: 'muted' }
    case 'waiting':
      return { label: 'Waiting for your next import', tone: 'muted' }
  }
}

export default function FixCheck(props: Props) {
  const { analysis: a, code, view } = props
  const saved = useLocalStore(fixChecks)
  if (!savedToHistory(a.identity)) return null
  const key = snapshotKey(a.identity)
  const importId = importIdOf(code, a.identity.updatedUtc)
  if (!importId) return null
  const check = saved.find((f) => f.key === key)

  if (view === 'offer') {
    // Every elemental resistance finding, so a gap that ranks below the Next steps can still be chosen.
    const offers = [...new Set(a.recommendations.recommendations.map(fixElementOf))].flatMap((element) => {
      const start = element && startFixCheck(a, element, importId)
      return start ? [start] : []
    })
    if (!offers.length) return null
    return (
      <section className="v2-card mt-3 min-w-0" data-testid="fix-offer" aria-label="Check a resistance fix">
        <p className="text-sm text-ink-dim">Check a fix on your next import:</p>
        <ul>
          {offers.map((start) => (
            <li key={start.element} className="flex flex-wrap items-center justify-between gap-2 py-1">
              <span className="tabular text-sm text-ink">
                {NAME[start.element]} resistance {start.from.value}% of {start.from.max}%
              </span>
              <a
                href="#progress"
                className="btn btn-quiet btn-sm min-h-11"
                // Choosing the one already tracked keeps where it started.
                onClick={() => check?.element !== start.element && setFix(key, start)}
              >
                {check?.element === start.element ? 'Tracking: see Progress' : 'Track this fix'}
                <span className="sr-only">: {NAME[start.element]} resistance</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    )
  }

  if (!check) return null
  const result = checkFix(check, a, importId)
  const verdict = fixVerdict(result)
  const name = NAME[check.element]

  if (view === 'note') {
    if (result.status === 'waiting') return null
    return (
      <p className="mb-3 flex flex-wrap items-center gap-x-2 text-sm text-ink" data-testid="fix-note">
        Your {name} fix: <StatusChip tone={verdict.tone}>{verdict.label}</StatusChip>
        <a href="#progress" className="inline-flex min-h-11 items-center text-accent underline">
          See what was read
        </a>
      </p>
    )
  }

  const pct = (v: number | null) => (v === null ? 'unknown' : `${v}%`)
  const closed = result.status === 'closed'
  return (
    <section data-surface="data" data-testid="fix-check" className="card flex min-w-0 flex-col gap-3" aria-labelledby="fix-check-title">
      <h3 id="fix-check-title" className="h3">
        Your fix: {name} resistance
      </h3>
      <p className="tabular text-lg text-ink">
        {result.status === 'waiting' ? pct(check.from.value) : `${pct(check.from.value)} → ${pct(result.value)}`}
        <span className="text-sm text-ink-mute"> · cap {pct(result.status === 'waiting' ? check.from.max : result.max)}</span>
      </p>
      <p>
        <StatusChip tone={verdict.tone}>{verdict.label}</StatusChip>
      </p>
      {result.largestHit ? (
        <p className="text-sm text-danger">
          The largest hit you survive also fell: {fmt(result.largestHit.before)} → {fmt(result.largestHit.after)}.
        </p>
      ) : null}
      {closed ? null : (
        <p className="text-sm text-ink-dim">
          Change your gear, then choose Load another above and import the character again under the name{' '}
          <span className="break-words text-ink">{a.identity.name}</span>.
        </p>
      )}
      <button type="button" className="btn btn-quiet btn-sm self-start" onClick={() => setFix(key, null)}>
        {closed ? 'Done' : 'Stop tracking'}
      </button>
    </section>
  )
}
