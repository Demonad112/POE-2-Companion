'use client'

/**
 * The verdict plate (B1), first view of the character page: one sentence-case verdict read from core's `verdict()`
 * (the weakest axis's top finding), the class and level under it, the three grades beside it, then the four figures,
 * the resistances and the copy-link / share-card actions.
 *
 * Every value is read straight off the analysis; nothing here is computed. A figure the data doesn't have reads
 * "not reported" or drops out rather than showing a zero.
 */

import { Fragment, useEffect, useMemo, useRef, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { dataAge, headlineDps, mainSkillDps, sealNotes, toSnapshot, verdict, type Analysis, type DamageAxis, type DefenceAxis, type GearReview } from '@poe2/core'
import { Constellation } from './Constellation'
import { Diamond, cap } from './dmg'
import { useFirstView } from '@/hooks/useFirstView'
import '@/styles/bars.css'
import '@/styles/buildcard.css'
import { sourceLabel } from '@/lib/characterName'

let mountedAt: number | null = null
const subscribeNever = () => () => {}
const clientNow = (): number => (mountedAt ??= Date.now())
const serverNow = (): number | null => null

const GRADE_TONE: Record<string, string> = { S: 'var(--good)', A: 'var(--good)', B: 'var(--accent)', C: 'var(--warn)', D: 'var(--danger)' }

export interface AxesState {
  defence: DefenceAxis
  /** The gear review once graded; null while grading or when the data failed. */
  gear: GearReview | null
  gearState: 'ready' | 'loading' | 'closed'
  damage: DamageAxis | null
  /** False until the damage grade has settled (the browser engine may still be running). */
  damageReady: boolean
}

/**
 * The grade seals (B2): three rotated squares, Defence, Gear, Damage, each graded on its own (no overall letter). The
 * grade's tone colours the letter and a 2px inner ring; the axis name and one short reason from core sit under it.
 * They stamp in once on first view, in order; reduced motion shows them still (styles/buildcard.css).
 */
function GradeSeals({ defence, gear, gearState, damage }: AxesState) {
  const seen = useFirstView<HTMLUListElement>()
  const notes = sealNotes({ defence, gear, damage })
  const gearLetter = gear?.axis.grade ?? null
  const seals = [
    { id: 'defence', label: 'Defence', letter: defence.letter, tone: defence.grade ?? defence.range?.worst ?? null, note: notes.defence },
    { id: 'gear', label: 'Gear', letter: gearLetter, tone: gearLetter, note: notes.gear ?? (gearState === 'loading' ? 'Grading your items…' : gear ? 'No item could be graded' : 'Not graded') },
    { id: 'damage', label: 'Damage', letter: damage?.letter ?? null, tone: damage?.grade ?? null, note: notes.damage ?? 'No main-skill DPS in this code' },
  ]
  return (
    <ul ref={seen} className="seals" aria-label="Grades" data-axis-chips>
      {seals.map((c, i) => (
        <li key={c.id} data-seal={c.id} style={{ '--tone': c.tone ? GRADE_TONE[c.tone] ?? 'var(--accent)' : 'var(--line-strong)', '--i': i } as CSSProperties}>
          <span className="seal" aria-hidden>
            <span data-seal-letter>{c.letter ?? '—'}</span>
          </span>
          <span className="sr-only">{`${c.label} ${c.letter ?? 'not graded'}`}</span>
          <span className="seal-name label-metric" aria-hidden>
            {c.label}
          </span>
          <span className="seal-note">{c.note}</span>
        </li>
      ))}
    </ul>
  )
}

/** A tile figure as text: the whole number, as "Why these grades" and the Damage tab show it (A2). */
function whole(n: number): string {
  return Math.round(n).toLocaleString()
}

/**
 * A tile figure. The final text is in the DOM from the first paint (`data-value` holds the number); unless motion is
 * reduced it then counts up from 80 % over 480 ms and lands on the same text.
 */
function Figure({ value, delay }: { value: number | null; delay: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || value === null || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const start = performance.now() + delay
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 480))
      el.textContent = whole(value * (0.8 + 0.2 * (1 - (1 - t) ** 3)))
      if (t < 1) raf = requestAnimationFrame(tick)
      else el.textContent = whole(value)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      el.textContent = whole(value)
    }
  }, [value, delay])
  if (value === null) return <span className="bc-val" data-missing>not reported</span>
  return (
    <span ref={ref} className="bc-val tabular" data-value={value}>
      {whole(value)}
    </span>
  )
}

/** The verdict with each figure in it set in tabular mono (Three Voices: serif words, mono figures). */
export function VerdictText({ text }: { text: string }) {
  const parts = text.split(/(\d[\d,.]*\d|\d)/)
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <span key={i} className="vp-fig">
            {p}
          </span>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  )
}

/** Resistance bars are drawn to a 0–90% scale so values above the cap stay visible (same scale as the Defence tab). */
const RES_SCALE = 90
const RES_TYPES = ['fire', 'cold', 'lightning', 'chaos'] as const

export function Showcase({ analysis, axes, settled: final, children }: { analysis: Analysis; axes: AxesState; settled: boolean; children?: ReactNode }) {
  const { identity, defense, dps } = analysis
  const nowMs = useSyncExternalStore(subscribeNever, clientNow, serverNow)
  const age = nowMs === null ? null : dataAge(identity.updatedUtc, new Date(nowMs))
  const snap = toSnapshot(analysis, '')
  const skill = dps.primary
  // One DPS figure: the hit DPS PoB calls TotalDPS, the same number the Sheet shows.
  const headline = headlineDps(skill)
  const hitType = defense.lowestMaximumHitType
  const seen = useFirstView<HTMLUListElement>()
  // The verdict waits for every axis to settle, so it is written once and does not jump from one axis to another.
  const settled = axes.gearState !== 'loading' && axes.damageReady
  const said = useMemo(
    () => (settled ? verdict({ defence: axes.defence, defense, gear: axes.gear, damage: axes.damage }) : null),
    [settled, axes.defence, axes.gear, axes.damage, defense],
  )
  const who = [identity.name, identity.className, identity.level === null ? null : `level ${identity.level}`].filter(Boolean).join(', ')
  const tiles: { label: string; value: number | null; sub?: string; tone?: string }[] = [
    { label: 'Main skill DPS', value: mainSkillDps(dps), sub: skill ? `${skill.name}${headline?.includesDot ? ', incl. damage over time' : ''}` : undefined },
    { label: 'Largest hit', value: snap.weakestHit && snap.weakestHit > 0 ? snap.weakestHit : null, sub: hitType ? `${cap(hitType)}, your lowest` : undefined, tone: 'var(--danger)' },
    { label: 'Life', value: snap.life && snap.life > 0 ? snap.life : null },
    { label: 'Energy shield', value: snap.energyShield && snap.energyShield > 0 ? snap.energyShield : null },
  ]
  const source = sourceLabel(analysis)

  return (
    <div data-showcase>
      <section aria-labelledby="verdict-title" className="bc vp" data-verdict-plate data-axis={said?.axis ?? undefined}>
        <Constellation analysis={analysis} defence={axes.defence} damage={axes.damage} damagePending={!axes.damageReady} settled={final} />
        <div className="vp-head">
          <div className="vp-say">
            {said ? (
              <>
                <h2 id="verdict-title" className="vp-verdict title-sentence">
                  <VerdictText text={said.text} />
                </h2>
                {said.detail ? <p className="vp-detail">{said.detail}</p> : null}
              </>
            ) : (
              <>
                <h2 id="verdict-title" className="sr-only">
                  Reading your build
                </h2>
                <div className="vp-wait" aria-hidden />
              </>
            )}
            <p className="vp-who">{who ? `${cap(who)}.` : 'Character.'}</p>
          </div>
          <div className="vp-seals">
            <GradeSeals {...axes} />
            <a href="#assessment" onClick={() => document.getElementById('assessment')?.setAttribute('open', '')} className="vp-why">
              Why these grades
            </a>
          </div>
        </div>
        <div className="gold-rule vp-rule" aria-hidden />

        <dl className="bc-tiles">
          {tiles.map((t, i) => (
            <div key={t.label} className="bc-tile" style={t.tone && t.value !== null ? ({ '--c': t.tone } as CSSProperties) : undefined}>
              <dt>{t.label}</dt>
              <dd>
                <Figure value={t.value} delay={i * 40} />
                {t.sub && t.value !== null ? <span className="bc-sub">{t.sub}</span> : null}
              </dd>
            </div>
          ))}
        </dl>

        <ul ref={seen} className="bc-res" aria-label="Resistances">
          {RES_TYPES.map((type) => {
            const r = defense.resistances.find((x) => x.type === type)
            const known = r?.value != null && r.max != null
            const short = known && r!.underCap != null && r!.underCap > 0
            const pos = (v: number) => `${(Math.max(0, Math.min(RES_SCALE, v)) / RES_SCALE) * 100}%`
            return (
              <li key={type} data-short={short || undefined}>
                <span className="bc-res-label">
                  <Diamond type={type} />
                  <span>{cap(type)}</span>
                  <b className="tabular">
                    {known ? (
                      <>
                        {r!.value}
                        <em> / {r!.max}</em>
                      </>
                    ) : (
                      'unknown'
                    )}
                  </b>
                  {short ? <span className="bc-res-short">{r!.underCap} under</span> : null}
                </span>
                <span className="etrough" data-size="sm" aria-hidden>
                  <span className="ewell">{known ? <span className="efill egrow" data-abs data-dmg={type} style={{ width: pos(Math.min(r!.value!, r!.max!)) }} /> : null}</span>
                  {known ? <span className="ecap" style={{ '--at': Math.min(r!.max!, RES_SCALE) / RES_SCALE } as CSSProperties} /> : null}
                </span>
              </li>
            )
          })}
        </ul>

        <div className="bc-actions">
          {children}
          <p className="bc-source">
            {source ? `${source}. ` : ''}
            {age && age.hours !== null ? (
              <time className={age.stale ? 'text-danger' : undefined} dateTime={identity.updatedUtc ?? undefined}>
                {cap(age.label)}
                {age.stale ? ', re-import before buying' : ''}.{' '}
              </time>
            ) : null}
            Resistances on a 0–90% scale; the gold pin is the cap.
          </p>
        </div>
      </section>
    </div>
  )
}
