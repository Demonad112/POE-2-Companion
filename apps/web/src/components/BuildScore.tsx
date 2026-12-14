'use client'

/**
 * "Why these grades" (B4): the working behind the seals. The defence score against its rubric, what is holding up,
 * the gaps, the damage rubric and the cross-validated chip, all read from core; the assumptions and the pool behind
 * Pro detail. Trust comes from showing the working, not from repeating the fixes.
 */

import type { CSSProperties } from 'react'
import { GEAR_SCORE, type BuildAssessment, type DamageAxis, type DefenceAxis, type KeystoneEffects } from '@poe2/core'
import { ProOnly } from './shared/ProToggle'
import { Tag, fmt } from './ui'
import '@/styles/bars.css'

const pct = (n: number) => `${Math.round(n * 100)}%`
const bandMin = (g: 'S' | 'A' | 'B' | 'C') => GEAR_SCORE.grades.find((b) => b.grade === g)!.min
const at = (n: number) => ({ '--at': Math.max(0, Math.min(1, n)) }) as CSSProperties

/**
 * The defence score against its rubric (B4): an engraved bar filled to the score, a dashed mark where A starts and the
 * gold pin where S starts, both from the grade bands in core. A range (part of the axis went ungraded) fills to its
 * low end and hatches up to its high end.
 */
function DefenceScore({ axis }: { axis: DefenceAxis }) {
  const low = axis.score ?? axis.range?.min ?? null
  const high = axis.score ?? axis.range?.max ?? null
  if (low === null || high === null) return null
  const figure = low === high ? pct(low) : `${pct(low)}–${pct(high)}`
  const bands = (['S', 'A', 'B', 'C'] as const).map((g) => `${g} from ${bandMin(g)}%`).join(', ')
  return (
    <div className="flex flex-col gap-2" data-defence-score>
      <div className="flex items-baseline justify-between gap-3">
        <span className="label-metric">Defence score</span>
        <span className="tabular font-mono text-sm text-ink">{figure}</span>
      </div>
      <span className="etrough" data-size="sm" role="img" aria-label={`Defence score ${figure} of the rubric; A from ${bandMin('A')}%, S from ${bandMin('S')}%`}>
        <span className="ewell">
          <span className="efill egrow" data-abs data-dmg="accent" style={{ width: pct(low) }} />
          {high > low ? (
            <span
              className="absolute inset-y-0"
              style={{ left: pct(low), width: `calc(${pct(high)} - ${pct(low)})`, background: 'repeating-linear-gradient(45deg, var(--accent-dim) 0 3px, transparent 3px 6px)' }}
            />
          ) : null}
        </span>
        <span className="emark" style={at(bandMin('A') / 100)} />
        <span className="ecap" style={at(bandMin('S') / 100)} />
      </span>
      <p className="text-xs leading-relaxed text-ink-mute">
        Rubric: largest hit survived, elemental and chaos resistance. {bands}. The dashed mark is A, the gold pin is S.
        {axis.missing ? ` ${axis.missing}` : ''}
      </p>
    </div>
  )
}

/** What a damage grade means, from core's bands: the time to kill a base rare. */
function DamageRubric({ damage }: { damage: DamageAxis }) {
  const bands = damage.bands
    .map((b, i) => (b.maxTtk === null ? `${b.grade} slower than ${damage.bands[i - 1]!.maxTtk} s` : `${b.grade} at ${b.maxTtk} s or less`))
    .join(', ')
  return (
    <p className="text-xs leading-relaxed text-ink-mute" data-damage-bands>
      Damage rubric: the time to kill a base rare. {bands}.
    </p>
  )
}

function KeystoneList({ title, intro, items }: { title: string; intro: string; items: KeystoneEffects['unverified'] }) {
  if (!items.length) return null
  return (
    <div className="border border-warn/40 p-4">
      <h3 className="label-metric text-warn">{title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-ink-mute">
        {intro}
      </p>
      <ul className="mt-2 space-y-1.5">
        {items.map((u) => (
          <li key={u.keystone} className="text-xs leading-relaxed text-ink-dim">
            <span className="font-medium text-ink">{u.keystone}</span> — {u.reason}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function BuildScore({
  assessment,
  keystones,
  axis = null,
  damage = null,
  crossValidated = false,
}: {
  assessment: BuildAssessment
  keystones: KeystoneEffects
  /** The defence axis: its score is drawn against the rubric. */
  axis?: DefenceAxis | null
  damage?: DamageAxis | null
  /** PoB's own stats were read and agree with the analysis (`Analysis.pobStats`). */
  crossValidated?: boolean
}) {
  const critical = assessment.weaknesses.filter((w) => w.severity === 'critical')
  const warnings = assessment.weaknesses.filter((w) => w.severity === 'warning')

  return (
    <details id="assessment" data-surface="data" className="card group min-w-0" open>
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 [&::-webkit-details-marker]:hidden">
        <span className="h3 flex-1">Why these grades</span>
        {crossValidated ? <Tag tone="good">Cross-validated</Tag> : null}
      </summary>
      <div className="dbody flex flex-col gap-4 border-t border-line">
        {axis ? <DefenceScore axis={axis} /> : null}

        <div className="flex flex-col gap-2 border-t border-line pt-4" data-holding-up>
          <h3 className="label-metric text-good">Holding up</h3>
          {assessment.strengths.length ? (
            <ul className="flex flex-col gap-1.5">
              {assessment.strengths.map((s) => (
                <li key={s} className="text-sm leading-relaxed text-ink-dim">
                  {s}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-mute">Nothing stands out yet.</p>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-line pt-4" data-gaps>
          <h3 className="label-metric text-danger">Gaps</h3>
          {critical.length + warnings.length ? (
            <ul className="flex flex-col gap-1.5">
              {[...critical, ...warnings].map((w) => (
                <li key={w.text} className="text-sm leading-relaxed text-ink-dim">
                  {w.text}
                  {w.severity === 'critical' ? (
                    <span className="ml-1.5 align-middle">
                      <Tag tone="danger">critical</Tag>
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-mute">No gaps found.</p>
          )}
        </div>

        {damage ? (
          <div className="border-t border-line pt-4">
            <DamageRubric damage={damage} />
          </div>
        ) : null}

        <ProOnly>
          <div className="flex flex-col gap-2 border-t border-line pt-4">
            <p className="text-xs leading-relaxed text-ink-dim">{assessment.note}</p>
            {/*
              The keystone-corrected pool. Naming its parts is the point: a keystone may have converted life or energy
              shield away, and calling the total "life + ES" regardless would credit the build with a buffer it does
              not have. Ward is never part of it.
            */}
            <p className="text-xs leading-relaxed text-ink-mute">
              Defensive pool <span className="tabular font-semibold text-ink-dim">{fmt(assessment.pool.total)}</span>, {assessment.pool.label}
              {assessment.pool.excluded.length ? <>, with {assessment.pool.excluded.join(' and ')} excluded by an allocated keystone</> : null}.
            </p>
            {assessment.caveats.length ? (
              <ul className="flex flex-col gap-1.5" aria-label="What this verdict assumes">
                {assessment.caveats.map((c) => (
                  <li key={c} className="text-xs leading-relaxed text-ink-mute">
                    {c}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </ProOnly>

        {keystones.notes.length ? (
          <div className="border-t border-line pt-4">
            <h3 className="label-metric mb-2">Keystones changing how this reads</h3>
            <ul className="space-y-2">
              {keystones.notes.map((n) => (
                <li key={n.keystone} className="bg-surface-sunken px-3 py-2">
                  <span className="text-xs font-medium text-ink">{n.keystone}</span>
                  {keystones.fromTree?.includes(n.keystone) ? <span className="ml-2 text-xs text-ink-mute">from the tree, not confirmable</span> : null}
                  {n.pobSupport && n.pobSupport !== 'full' ? (
                    <span className="ml-2 text-xs text-ink-mute">{n.pobSupport === 'none' ? 'PoB does not calculate this' : 'PoB only partly calculates this'}</span>
                  ) : null}
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-dim">{n.text}</p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <KeystoneList
          title="Contradicted by your stats"
          intro="Ignored: the stats rule these out. Re-import once poe.ninja reindexes the character after a tree change."
          items={keystones.unverified.filter((u) => u.kind === 'contradicted')}
        />
        <KeystoneList
          title="Not confirmed"
          intro="On your tree, but poe.ninja didn’t report the stat that would confirm them, so they were left out. Check them in-game."
          items={keystones.unverified.filter((u) => u.kind !== 'contradicted')}
        />
      </div>
    </details>
  )
}
