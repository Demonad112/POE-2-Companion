'use client'

/**
 * D1, the Defence tab's verdict: what kills you first and your best ceiling (one sentence from core), how a hit gets
 * through (avoid, absorb, breaks at), one bar from that first hit to the effective health pool, the fixes in order,
 * and the defence seal. Every sentence and figure comes from `@poe2/core`; this only lays it out.
 */

import type { CSSProperties } from 'react'
import { defenceHeadline, type DefenceAxis, type DefenseSummary } from '@poe2/core'
import { useFirstView } from '@/hooks/useFirstView'
import { fmt } from '../ui'
import { VerdictText } from './Showcase'
import '@/styles/bars.css'
import '@/styles/buildcard.css'
import '@/styles/defence.css'

const GRADE_TONE: Record<string, string> = { S: 'var(--good)', A: 'var(--good)', B: 'var(--accent)', C: 'var(--warn)', D: 'var(--danger)' }

interface Figure {
  value: string
  label: string
  danger?: boolean
}

function Step({ title, figures, danger }: { title: string; figures: Figure[]; danger?: boolean }) {
  return (
    <div className="df-step" data-danger={danger ? '' : undefined}>
      <span className="label-metric df-step-title">{title}</span>
      {figures.length ? (
        figures.map((f) => (
          <span key={f.label} className="df-fig">
            <span className="df-fig-value" data-danger={f.danger ? '' : undefined}>
              {f.value}
            </span>
            <span className="df-fig-label">{f.label}</span>
          </span>
        ))
      ) : (
        <span className="df-fig-label">None reported</span>
      )}
    </div>
  )
}

function GapBar({ hit, pool, type, text }: { hit: number; pool: number; type: string; text: string }) {
  const seen = useFirstView<HTMLDivElement>()
  const scale = Math.max(hit, pool)
  const pos = (v: number) => `${(Math.max(0, Math.min(scale, v)) / scale) * 100}%`
  return (
    <div ref={seen} className="df-gap" data-defence-gap>
      <span
        role="img"
        aria-label={`A ${type} hit of ${fmt(hit)} kills you; your effective health pool is ${fmt(pool)}.`}
        className="etrough"
      >
        <span className="ewell">
          <span className="efill egrow" data-abs data-dmg={type} style={{ width: pos(hit) }} />
          {pool > hit ? <span className="df-gap-short" style={{ left: pos(hit), width: `calc(${pos(pool)} - ${pos(hit)})` }} /> : null}
        </span>
        <span className="emark" style={{ '--at': Math.min(1, pool / scale) } as CSSProperties} />
      </span>
      <span className="df-gap-ends" aria-hidden>
        <span>
          <span className="df-gap-num" data-danger="">
            {fmt(hit)}
          </span>{' '}
          kills you
        </span>
        <span>
          Health pool <span className="df-gap-num">{fmt(pool)}</span>
        </span>
      </span>
      <p className="df-note">{text}</p>
    </div>
  )
}

export function DefenceHeadline({ d, axis }: { d: DefenseSummary; axis: DefenceAxis }) {
  const seals = useFirstView<HTMLDivElement>()
  const h = defenceHeadline(d, axis)
  const avoid: Figure[] = [
    d.evadeChance !== null ? { value: `${fmt(d.evadeChance)}%`, label: 'evade' } : null,
    d.deflectChance !== null ? { value: `${fmt(d.deflectChance)}%`, label: 'deflect' } : null,
    d.blockChance ? { value: `${fmt(d.blockChance)}%`, label: 'block' } : null,
  ].filter((f): f is Figure => f !== null)
  const absorb: Figure[] = [
    d.energyShield ? { value: fmt(d.energyShield), label: 'energy shield' } : null,
    d.life !== null ? { value: fmt(d.life), label: 'life' } : null,
    d.ward ? { value: fmt(d.ward), label: 'ward' } : null,
  ].filter((f): f is Figure => f !== null)
  const breaks: Figure[] = h.breaksAt.map((b, i) => ({ value: fmt(b.value), label: `${b.type} hit`, danger: i === 0 }))
  const tone = axis.grade ? GRADE_TONE[axis.grade] : axis.range ? GRADE_TONE[axis.range.worst] : 'var(--line-strong)'

  return (
    <section aria-labelledby="defence-verdict" className="bc vp df-head" data-defence-headline>
      <div className="vp-head">
        <div className="vp-say">
          <h3 id="defence-verdict" className="vp-verdict title-sentence">
            {h.text ? <VerdictText text={h.text} /> : 'Your defences, from the code.'}
          </h3>
          {h.breaksAt.length ? (
            <div role="group" aria-label="How a hit gets through your defences" className="df-chain">
              <Step title="1. Avoid" figures={avoid} />
              <span className="df-link" aria-hidden />
              <Step title="2. Absorb" figures={absorb} />
              <span className="df-link" aria-hidden />
              <Step title="3. Breaks at" figures={breaks} danger />
            </div>
          ) : (
            <p className="vp-detail">This code reports no hit sizes, so what kills you first can’t be read.</p>
          )}
          {h.gap ? <GapBar {...h.gap} /> : null}
          {h.next ? <p className="vp-detail">{h.next}</p> : null}
        </div>
        <div ref={seals} className="df-seal">
          <span className="seal" style={{ '--tone': tone } as CSSProperties} aria-hidden>
            <span data-seal-letter>{axis.letter}</span>
          </span>
          <span className="seal-name label-metric">Defence grade {axis.letter}</span>
          {h.sealNote ? <span className="seal-note">{h.sealNote}</span> : null}
        </div>
      </div>
      {axis.tips.length ? (
        <>
          <div className="gold-rule vp-rule" aria-hidden />
          <ol className="df-tips" aria-label="Fix these first">
            {axis.tips.map((t) => (
              <li key={`${t.kind}-${t.type}`} data-defence-tip={t.kind}>
                {t.text}
              </li>
            ))}
          </ol>
        </>
      ) : null}
    </section>
  )
}
