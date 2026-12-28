'use client'

/**
 * The constellation (CONTEXT.md): the character's health checks as stars in its class figure, at the back of the
 * verdict plate. Every judgement and sentence comes from core's `healthChecks`; this only draws them.
 */

import { useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import {
  baseClassOf,
  fixedChecks,
  healthChecks,
  importMark,
  provenImmunities,
  snapshotKey,
  type Analysis,
  type DamageAxis,
  type DefenceAxis,
  type HealthCheck,
  type HealthCheckId,
  type HealthStatus,
} from '@poe2/core'
import { SHAPES, sparkPoints } from '@/lib/constellationShapes'
import { recordFor, saveRecord } from '@/lib/healthRecord'
import { useCharacterSlot, useSay } from '@/lib/characterSlot'
import { damageLever } from './topFixesData'
import '@/styles/constellation.css'

const LABEL: Record<HealthCheckId, { short: string; long: string; href: string; detail: string }> = {
  fire: { short: 'Fire', long: 'Fire resistance', href: '#defence-checklist', detail: 'See defences' },
  cold: { short: 'Cold', long: 'Cold resistance', href: '#defence-checklist', detail: 'See defences' },
  lightning: { short: 'Lightning', long: 'Lightning resistance', href: '#defence-checklist', detail: 'See defences' },
  chaos: { short: 'Chaos', long: 'Chaos resistance', href: '#defence-checklist', detail: 'See defences' },
  'largest-hit': { short: 'Largest hit', long: 'Largest hit', href: '#defences', detail: 'See defences' },
  damage: { short: 'Damage', long: 'Damage', href: '#damage', detail: 'See damage' },
}

const STATUS: Record<HealthStatus, string> = { fine: 'fine', 'needs-work': 'needs work', unknown: 'unknown' }

/**
 * The checks this import fixed, and records what they read now. Nothing is recorded until the analysis is final
 * (`settled`), and only for a character with a name to tie the next import to.
 */
function useFixed(analysis: Analysis, checks: HealthCheck[], settled: boolean): ReadonlySet<HealthCheckId> {
  const { account, name } = analysis.identity
  const key = account && name ? snapshotKey(analysis.identity) : ''
  // A reference build is only being looked at: it reads no record and saves none.
  const personal = useCharacterSlot() === 'personal'
  // Read before the effect below saves this import, so the comparison is against the previous one.
  const next = useMemo(() => (personal && settled && key ? fixedChecks(recordFor(key), checks, importMark(analysis)) : null), [analysis, checks, settled, key, personal])
  useEffect(() => {
    if (next) saveRecord(key, next.record)
  }, [next, key])
  return useMemo(() => new Set(next?.fixed ?? []), [next])
}

export function Constellation({
  analysis,
  defence,
  damage,
  damagePending,
  damageDataFailed,
  settled,
  onLink,
}: {
  analysis: Analysis
  defence: DefenceAxis
  damage: DamageAxis | null
  damagePending: boolean
  damageDataFailed: boolean
  settled: boolean
  /** Opens a link's hash in place of the browser. The Builds tab needs it: the address bar drives your own character only. */
  onLink?: (hash: string) => void
}) {
  const say = useSay()
  const checks = useMemo(
    () => healthChecks({ analysis, defence, damage, damagePending, damageDataFailed, damageLever: damageLever(analysis.recommendations) }),
    [analysis, defence, damage, damagePending, damageDataFailed],
  )
  const immunities = useMemo(() => provenImmunities(analysis), [analysis])
  const fixed = useFixed(analysis, checks, settled && !damagePending)
  const [open, setOpen] = useState<HealthCheckId | null>(null)

  const base = baseClassOf(analysis.identity.className) ?? 'generic'
  const shape = SHAPES[base]
  const points = [...shape.stars, ...shape.extra]
  const shown = checks.find((c) => c.id === open) ?? null

  const close = () => {
    setOpen(null)
    document.getElementById(`cst-star-${open}`)?.focus()
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && open) close()
  }

  return (
    <div className="cst" data-constellation={base} onKeyDown={onKey}>
      <div className="cst-field">
        <svg className="cst-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden focusable="false">
          {shape.lines.map(([a, b]) => (
            <line key={`${a}-${b}`} x1={points[a]![0]} y1={points[a]![1]} x2={points[b]![0]} y2={points[b]![1]} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        {sparkPoints(shape, immunities.length).map(([x, y], i) => (
          <span key={i} className="cst-spark" data-spark={immunities[i]!.ailment} style={{ left: `${x}%`, top: `${y}%` }} aria-hidden />
        ))}
        <ul className="cst-stars" aria-label="Health checks">
          {checks.map((c, i) => (
            <li key={c.id} style={{ left: `${shape.stars[i]![0]}%`, top: `${shape.stars[i]![1]}%` }}>
              <button
                type="button"
                id={`cst-star-${c.id}`}
                className="cst-star"
                data-star={c.id}
                data-status={c.status}
                data-flare={fixed.has(c.id) || undefined}
                aria-expanded={open === c.id}
                aria-controls="cst-panel"
                aria-label={`${LABEL[c.id].long}: ${STATUS[c.status]}${fixed.has(c.id) ? ', fixed by this import' : ''}`}
                onClick={() => setOpen((o) => (o === c.id ? null : c.id))}
              >
                <span className="cst-mark" aria-hidden />
                <span className="cst-label" aria-hidden>
                  {LABEL[c.id].short}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {immunities.length ? (
        <p className="cst-immune" title={immunities.map((i) => `${i.ailment}: ${i.sources.join(', ')}`).join('; ')}>
          Proven immune to {immunities.map((i) => i.ailment).join(', ')}.
        </p>
      ) : null}
      <div id="cst-panel" aria-live="polite">
        {shown ? (
          <div className="cst-panel" data-cst-panel={shown.id}>
            <div className="cst-panel-head">
              <h3>
                {LABEL[shown.id].long}: <span data-status={shown.status}>{STATUS[shown.status]}</span>
              </h3>
              <button type="button" className="cst-close" onClick={close} aria-label="Close">
                ×
              </button>
            </div>
            <dl>
              <dt>Value</dt>
              <dd className="tabular">{shown.value ?? 'unknown'}</dd>
              <dt>{shown.status === 'needs-work' ? 'Problem' : 'Why'}</dt>
              <dd>{say(shown.problem)}</dd>
              {shown.nextStep ? (
                <>
                  <dt>Next step</dt>
                  <dd>{say(shown.nextStep)}</dd>
                </>
              ) : null}
            </dl>
            <a
              className="cst-more"
              href={LABEL[shown.id].href}
              onClick={(e) => {
                if (!onLink) return
                e.preventDefault()
                onLink(LABEL[shown.id].href)
              }}
            >
              {LABEL[shown.id].detail}
            </a>
          </div>
        ) : null}
      </div>
    </div>
  )
}
