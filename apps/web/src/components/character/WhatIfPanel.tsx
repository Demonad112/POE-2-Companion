'use client'

/**
 * What-if: move a resistance, or tick a suggested re-craft, and the largest
 * survivable hit, the grade and the findings are recomputed by running the
 * same engine on a patched copy of the character. Nothing here is saved, and
 * the numbers are an estimate: see `whatIfDefense` in @poe2/core.
 */

import { useEffect, useMemo, useState } from 'react'
import {
  analyzeCharacter,
  whatIfModel,
  whatIfResistanceOverrides,
  type Analysis,
  type AnalyzeOptions,
  defenceAxis,
  type Recommendation,
  type WhatIfOverrides,
} from '@poe2/core'
import { useSay } from '@/lib/characterSlot'
import { Tag, fmt } from '../ui'
import { Accordion } from '../shared/Accordion'
import { Button, Range } from '../shared/controls'
import { CountUp } from '../shared/CountUp'

type ResType = 'fire' | 'cold' | 'lightning' | 'chaos'
const TYPES: ResType[] = ['fire', 'cold', 'lightning', 'chaos']
const COLOR: Record<ResType, string> = {
  fire: 'bg-fire',
  cold: 'bg-cold',
  lightning: 'bg-lightning',
  chaos: 'bg-chaos',
}
const SLIDER_MIN = -60
const SLIDER_MAX = 90

const RES_STAT = /^(fire|cold|lightning|chaos)Resistance$/

/** C15: the defence score as the percent the rest of the page shows (0.46 of 0.50 reads 92%), not the raw part. */
export const defenceScore = (a: Pick<Analysis, 'assessment' | 'defense'>): number | null => defenceAxis(a.assessment, a.defense).score
export const fmtDefence = (n: number | null) => (n === null ? '—' : `${Math.round(n * 100)}%`)

/** The headline grade: the defence axis (Batch 2.4); a range only when the max hit went unreported. */
function grade(a: Pick<Analysis, 'assessment' | 'defense'>): string {
  return defenceAxis(a.assessment, a.defense).letter
}

/** Suggested re-crafts that move a single resistance, with the size of the move. */
function resistanceRecrafts(recs: Recommendation[]): { rec: Recommendation; type: ResType; delta: number }[] {
  const out: { rec: Recommendation; type: ResType; delta: number }[] = []
  for (const rec of recs) {
    const m = rec.impact ? RES_STAT.exec(rec.impact.stat) : null
    if (!rec.impact || !m || !Number.isFinite(rec.impact.delta) || rec.impact.delta === 0) continue
    if (rec.category !== 'gear' && rec.cost.kind !== 'gear' && rec.cost.kind !== 'currency') continue
    out.push({ rec, type: m[1] as ResType, delta: rec.impact.delta })
  }
  return out
}

function Delta({ before, after, format = fmt }: { before: number | null; after: number | null; format?: (n: number | null) => string }) {
  const changed = before !== after
  return (
    <span className="tabular">
      <span className={changed ? 'text-ink-mute' : 'text-ink'}>{format(before)}</span>
      {changed ? (
        <>
          <span className="text-ink-mute"> → </span>
          <CountUp value={after} from={before} format={format} className="font-semibold text-accent" />
        </>
      ) : null}
    </span>
  )
}

export function WhatIfPanel({ analysis, options }: { analysis: Analysis; options: AnalyzeOptions }) {
  const say = useSay()
  // Keyed by value, not by `analysis` identity: the analysis is recomputed when the mod text finishes loading,
  // and that must not wipe the sliders the reader has already moved.
  const baseKey = JSON.stringify([
    analysis.model.name,
    ...TYPES.map((t) => analysis.defense.resistances.find((r) => r.type === t)?.value ?? null),
  ])
  const base = useMemo(() => {
    const [, ...values] = JSON.parse(baseKey) as [string, ...(number | null)[]]
    const map = {} as Record<ResType, number | null>
    TYPES.forEach((t, i) => (map[t] = values[i] ?? null))
    return map
  }, [baseKey])

  const [vals, setVals] = useState(base)
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set())
  const [result, setResult] = useState<{ key: string; analysis: Analysis } | null>(null)

  // A new character resets the experiment.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- re-seeding local state when the analysed character changes
    setVals(base)
    setTicked(new Set())
    setResult(null)
  }, [base])

  const recrafts = useMemo(() => resistanceRecrafts(analysis.recommendations.recommendations), [analysis])

  // C1: core applies each ticked re-craft whole, the line it removes as well as the one it adds.
  const overrides: WhatIfOverrides = useMemo(
    () => whatIfResistanceOverrides(analysis.defense, vals, recrafts.filter((r) => ticked.has(r.rec.id)).map((r) => r.rec)),
    [analysis.defense, vals, recrafts, ticked],
  )

  const key = JSON.stringify(overrides)
  const changed = Object.keys(overrides).length > 0

  useEffect(() => {
    if (!changed) return
    let cancelled = false
    void analyzeCharacter(whatIfModel(analysis.model, overrides), options)
      .then((next) => {
        if (!cancelled) setResult({ key, analysis: next })
      })
      .catch(() => {
        if (!cancelled) setResult(null)
      })
    return () => {
      cancelled = true
    }
  }, [analysis, options, overrides, key, changed])

  // While a new estimate runs, keep showing the last one rather than dropping back to the character's own numbers.
  const after = changed && result ? result.analysis : analysis
  const pending = changed && result?.key !== key
  const d0 = analysis.defense
  const d1 = after.defense
  const f0 = analysis.recommendations.recommendations.filter((r) => r.category !== 'question')
  const f1 = after.recommendations.recommendations.filter((r) => r.category !== 'question')

  const reset = () => {
    setVals(base)
    setTicked(new Set())
    setResult(null)
  }

  return (
    <Accordion id="what-if-fold" title="What-if resistances" summary="Move a resistance and see the largest hit and grade change">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="max-w-3xl text-xs leading-relaxed text-ink-dim">
          Move a slider or tick a suggested re-craft. The estimate re-runs the same grade and findings; nothing is saved.
        </p>
        {/* aria-disabled, not disabled: a disabled button drops keyboard focus to <body> the moment Reset runs. */}
        <Button size="sm" onClick={reset} aria-disabled={!changed && !ticked.size}>
          Reset
        </Button>
      </div>
      {/* minmax(0, 1fr): without it the one column grows to its widest child and runs off a 280 px screen (C6). */}
      <div id="what-if" className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[repeat(2,minmax(0,1fr))]">
        <div className="space-y-1">
          {TYPES.map((t) => {
            const start = base[t]
            const shown = overrides[t] ?? vals[t]
            const cap = d0.resistances.find((r) => r.type === t)?.max ?? 75
            return (
              <label key={t} className="block">
                <span className="flex flex-wrap items-center justify-between gap-x-2 text-sm">
                  <span className="flex items-center gap-2 capitalize">
                    <span className={`size-2.5 ${COLOR[t]}`} aria-hidden />
                    {t}
                  </span>
                  <span className="tabular text-xs text-ink-dim">
                    {start === null ? (
                      'not reported'
                    ) : (
                      <>
                        {shown}% <span className="text-ink-mute">/ cap {cap}%</span>
                        {shown !== start ? <span className="text-accent"> ({start}% now)</span> : null}
                      </>
                    )}
                  </span>
                </span>
                <Range
                  min={SLIDER_MIN}
                  max={SLIDER_MAX}
                  step={1}
                  disabled={start === null}
                  value={vals[t] ?? 0}
                  aria-label={`${t} resistance`}
                  onChange={(e) => setVals((v) => ({ ...v, [t]: Number(e.target.value) }))}
                />
              </label>
            )
          })}
        </div>

        <div aria-live="polite" className="space-y-3">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-2">
            <div className="min-w-0 rounded-md border border-line bg-surface-sunken p-3">
              <div className="label-metric">Largest hit</div>
              <div className="mt-1 text-lg font-semibold">
                <Delta before={d0.lowestMaximumHit} after={d1.lowestMaximumHit} />
              </div>
              <div className="text-[length:var(--fs-11)] text-ink-mute first-letter:uppercase">
                {d1.lowestMaximumHitType ?? 'unknown'} kills first
              </div>
            </div>
            <div className="min-w-0 rounded-md border border-line bg-surface-sunken p-3">
              <div className="label-metric">Grade</div>
              <div className="mt-1 text-lg font-semibold">
                <span className={grade(analysis) === grade(after) ? '' : 'text-ink-mute'}>
                  {grade(analysis)}
                </span>
                {grade(analysis) !== grade(after) ? (
                  <>
                    <span className="text-accent"> → </span>
                    {/* Keyed on the letter: the pulse plays each time the grade crosses a boundary, not on every move. */}
                    <span key={grade(after)} className="whatif-pulse text-accent">
                      {grade(after)}
                    </span>
                  </>
                ) : null}
              </div>
              <div className="text-[length:var(--fs-11)] text-ink-mute tabular">
                Defence <CountUp value={defenceScore(after)} format={fmtDefence} />
              </div>
            </div>
            <div className="min-w-0 rounded-md border border-line bg-surface-sunken p-3">
              <div className="label-metric">Findings</div>
              <div className="mt-1 text-lg font-semibold">
                <Delta before={f0.length} after={f1.length} />
              </div>
              <div className="text-[length:var(--fs-11)] text-ink-mute">{pending ? 'recomputing…' : 'actionable'}</div>
            </div>
          </div>

          <ul className="space-y-1 text-xs" aria-label="Largest survivable hit by damage type">
            {d1.maxHits.map((h) => {
              const was = d0.maxHits.find((m) => m.type === h.type)?.value ?? null
              const widest = Math.max(...d1.maxHits.map((m) => m.value), 1)
              return (
                <li key={h.type} className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="w-16 capitalize text-ink-dim">{h.type}</span>
                  <span className="relative h-1.5 min-w-12 flex-1 bg-surface-sunken">
                    <span
                      className={`block h-full transition-[width] duration-200 ease-out ${COLOR[h.type as ResType] ?? 'bg-physical'}`}
                      style={{ width: `${(h.value / widest) * 100}%` }}
                    />
                    {/* Where the bar started, so the move stays readable after the numbers settle. */}
                    {was !== null && was !== h.value ? (
                      <span
                        aria-hidden
                        className="whatif-ghost"
                        style={{ left: `${Math.min(100, (was / widest) * 100)}%` }}
                      />
                    ) : null}
                  </span>
                  <span className="ml-auto tabular text-right">
                    <Delta before={was} after={h.value} />
                  </span>
                  {h.isLowest ? <Tag tone="warn">weakest</Tag> : null}
                </li>
              )
            })}
          </ul>

          {f1.length ? (
            <ul className="space-y-1 border-t border-line pt-2 text-xs text-ink-dim">
              {f1.slice(0, 3).map((r) => (
                <li key={r.id}>• {say(r.action)}</li>
              ))}
              {f1.length > 3 ? <li className="text-ink-mute">+ {f1.length - 3} more in Findings</li> : null}
            </ul>
          ) : (
            <p className="border-t border-line pt-2 text-xs text-good">No actionable findings at these resistances.</p>
          )}
        </div>
      </div>

      {recrafts.length ? (
        <fieldset className="mt-5 border-t border-line pt-4">
          <legend className="eyebrow pr-2">Gear workbench — suggested re-crafts</legend>
          <ul className="grid gap-1 lg:grid-cols-2">
            {recrafts.map(({ rec, type, delta }) => (
              <li key={rec.id}>
                <label className="flex min-h-11 cursor-pointer items-start gap-2 py-1.5 text-xs">
                  {/* A 24 px cell around the checkbox, so its own target clears WCAG 2.5.8. */}
                  <span className="-mt-1 grid size-6 shrink-0 place-items-center">
                    <input
                      type="checkbox"
                      className="size-4"
                      checked={ticked.has(rec.id)}
                      onChange={(e) =>
                        setTicked((prev) => {
                          const next = new Set(prev)
                          if (e.target.checked) next.add(rec.id)
                          else next.delete(rec.id)
                          return next
                        })
                      }
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="font-medium text-ink capitalize">
                      {delta > 0 ? '+' : ''}
                      {delta}% {type}
                      {/* C1: what the swap gives up, so the tick doesn't read as a free gain. */}
                      {Object.entries(rec.resistanceChanges ?? {})
                        .filter(([, v]) => v < 0)
                        .map(([t, v]) => `, ${v}% ${t}`)
                        .join('')}
                    </span>
                    <span className="text-ink-dim"> · {say(rec.action)}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      ) : null}
    </Accordion>
  )
}
