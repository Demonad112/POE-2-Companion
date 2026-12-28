'use client'

/**
 * The character page's first view (Gilded Atlas v2): the banner (name, class and level, the source line, the actions
 * and the section tabs), then on Overview the verdict sentence from core's `verdict()` and the three grade cards,
 * Defence, Gear and Damage, each graded on its own.
 *
 * Every value is read straight off the analysis; nothing here is computed. A figure the data doesn't have drops out
 * rather than showing a zero, and a mockup slot with no data behind it is left out.
 */

import { critMultiplierText } from '@/lib/crit'
import { Fragment, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import { belowEndgame, dataAge, gearCard, headlineDps, sealNotes, verdict, type Analysis, type DamageAxis, type DefenceAxis, type GearReview } from '@poe2/core'
import { CharBanner, GradeCard, SplitBar, type DamageType } from '@/components/v2'
import { termLinks } from './termLinks'
import { cap } from './dmg'
import { Detail } from '@/components/shared/Detail'
import { RetryButton } from '@/components/shared/DataFailures'
import { characterName, sourceLabel } from '@/lib/characterName'
import { useSay } from '@/lib/characterSlot'
import '@/styles/buildcard.css'

let mountedAt: number | null = null
const subscribeNever = () => () => {}
const clientNow = (): number => (mountedAt ??= Date.now())
const serverNow = (): number | null => null

export interface AxesState {
  defence: DefenceAxis
  /** The gear review once graded; null while grading or when the data failed. */
  gear: GearReview | null
  gearState: 'ready' | 'loading' | 'closed'
  /** The data that did not load, when that is why gear has no grade. */
  gearFailed: 'item data' | 'gem data' | null
  damage: DamageAxis | null
  /** False until the damage grade has settled (the browser engine may still be running). */
  damageReady: boolean
  damageFailed: boolean
}

/** A figure as text: the whole number, as "Why these grades" and the Damage tab show it (A2). */
const whole = (n: number): string => Math.round(n).toLocaleString()

/** The verdict with each figure in it set apart (serif words, tabular figures). */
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

/**
 * The banner over every tab: name, class and level in the title (`.vp-who`, the hook the e2e waits on), the league or
 * source and the data's age under it, the actions at the right and the section tabs along the bottom.
 */
export function CharacterBanner({
  analysis,
  about,
  actions,
  tabs,
}: {
  analysis: Analysis
  /** A sample build's own line (its source, patch and guide), in place of the source. */
  about?: ReactNode
  actions?: ReactNode
  tabs?: ReactNode
}) {
  const { identity } = analysis
  const nowMs = useSyncExternalStore(subscribeNever, clientNow, serverNow)
  const age = nowMs === null ? null : dataAge(identity.updatedUtc, new Date(nowMs))
  const rest = [identity.className, identity.level === null ? null : `Level ${identity.level}`].filter(Boolean)
  const source = sourceLabel(analysis)
  return (
    <div data-showcase>
      <CharBanner
        className="v2 char-head"
        data-verdict-plate
        data-testid="char-banner"
        aria-label="Character"
        name={
          <span className="vp-who">
            {characterName(analysis)}
            {rest.length ? (
              <>
                <span className="sr-only">, </span>
                <span className="cb-rest">{rest.join(' · ')}</span>
              </>
            ) : null}
          </span>
        }
        meta={
          <span className="bc-source">
            {about ?? (source ? `${source}. ` : '')}
            {age && age.hours !== null ? (
              <time className={age.stale ? 'text-danger' : undefined} dateTime={identity.updatedUtc ?? undefined}>
                {cap(age.label)}
                {age.stale ? ', re-import before buying' : ''}.
              </time>
            ) : null}
          </span>
        }
        actions={actions}
        tabs={tabs}
      />
    </div>
  )
}

/** The verdict sentence under the banner, written once every axis has settled so it does not jump. */
export function VerdictLine({ analysis, axes }: { analysis: Analysis; axes: AxesState }) {
  const say = useSay()
  const settled = axes.gearState !== 'loading' && axes.damageReady
  const said = useMemo(
    () => (settled ? verdict({ defence: axes.defence, defense: analysis.defense, gear: axes.gear, damage: axes.damage, level: analysis.identity.level }) : null),
    [settled, axes.defence, axes.gear, axes.damage, analysis.defense, analysis.identity.level],
  )
  return (
    <section aria-labelledby="verdict-title" className="ov2-verdict" data-testid="verdict" data-axis={said?.axis ?? undefined}>
      {said ? (
        <>
          <h2 id="verdict-title" className="vp-verdict title-sentence">
            <VerdictText text={say(said.text)} />
          </h2>
          {said.detail ? <p className="vp-detail">{say(said.detail)}</p> : null}
        </>
      ) : (
        <>
          <h2 id="verdict-title" className="sr-only">
            {say('Reading your build')}
          </h2>
          <div className="vp-wait" aria-hidden />
        </>
      )}
    </section>
  )
}

/**
 * The three grade cards. Defence leads with the largest hit you survive, Gear with the item in the first gear step
 * (core's `gearCard`), Damage with the main skill's DPS and its split. Each card keeps `data-seal` and core's short note
 * (`sealNotes`): the score and the count are lines of their own, never in brackets beside the letter (CHAR-12).
 */
export function GradeCards({ analysis, axes }: { analysis: Analysis; axes: AxesState }) {
  const { defense, dps } = analysis
  const { defence, gear, gearState, gearFailed, damage, damageReady, damageFailed } = axes
  const say = useSay()
  const scale = belowEndgame(analysis.identity.level) ? 'endgame scale' : undefined
  const notes = sealNotes({ defence, gear, damage })

  const hit = defense.lowestMaximumHit !== null && defense.lowestMaximumHit > 0 ? defense.lowestMaximumHit : null
  const hitType = defense.lowestMaximumHitType
  const pool = [
    defense.life && defense.life > 0 ? ['Life', defense.life] : null,
    defense.energyShield && defense.energyShield > 0 ? ['ES', defense.energyShield] : null,
    defense.armour && defense.armour > 0 ? ['Armour', defense.armour] : null,
    defense.effectiveHealthPool && defense.effectiveHealthPool > 0 ? ['EHP', defense.effectiveHealthPool] : null,
  ].filter((x): x is [string, number] => x !== null)

  const graded = gear?.axis.grade ? gear.axis : null
  // Headline and advice come from the same line (CHAR-01).
  const lead = gear ? gearCard(gear) : null

  const skill = dps.primary
  const headline = headlineDps(skill)
  const multiplier = skill ? critMultiplierText(skill) : null
  const crit = skill
    ? [
        skill.critChance !== null ? ['Crit chance', `${skill.critChance.toFixed(1)}%`] : null,
        multiplier !== null ? ['Crit damage', multiplier] : null,
      ].filter((x): x is [string, string] => x !== null)
    : []

  const uses = skill && skill.rate !== null ? `${Math.round(skill.rate * 100) / 100}/s` : null

  return (
    <div className="ov2-grades" role="group" aria-label="Grades" data-axis-chips data-testid="grade-cards">
      <GradeCard
        data-seal="defence"
        icon="defence"
        category="Defence"
        letter={defence.letter}
        scale={scale}
        headline={hit !== null ? termLinks(`${whole(hit)} max ${hitType ?? ''} hit`.replace('  ', ' ')) : 'Largest hit not reported'}
        meta={[
          notes.defence ? <>{termLinks(cap(notes.defence))}</> : null,
          pool.length ? (
            <>
              {pool.map(([k, v], i) => (
                <Fragment key={k}>
                  {i ? ' · ' : ''}
                  {termLinks(k)} <b>{whole(v)}</b>
                </Fragment>
              ))}
            </>
          ) : null,
        ].filter((x) => x !== null)}
      />
      <GradeCard
        data-seal="gear"
        icon="gear"
        category="Gear"
        letter={graded?.grade ?? null}
        scale={graded ? scale : undefined}
        headline={
          graded
            ? lead?.headline
            : gearFailed
              ? `Not graded, couldn't load ${gearFailed}`
              : gearState === 'loading'
              ? say('Grading your items…')
              : gear
                ? 'No item could be graded'
                : 'Not graded'
        }
        open={!!gearFailed}
        meta={
          gearFailed
            ? [<RetryButton key="retry" />]
            : [
                lead?.advice ? <Detail key="lead" text={{ basic: say(lead.advice.basic), pro: lead.advice.pro && say(lead.advice.pro) }} /> : null,
                graded ? (
                  <Fragment key="notes">
                    {notes.gear}.{lead?.also ? <> <Detail text={{ basic: say(lead.also.basic), pro: lead.also.pro && say(lead.also.pro) }} /></> : null}
                  </Fragment>
                ) : null,
              ].filter((x) => x !== null)
        }
      />
      <GradeCard
        data-seal="damage"
        icon="damage"
        category="Damage"
        letter={damage?.letter ?? null}
        scale={damage ? scale : undefined}
        open={damageFailed}
        headline={
          skill && headline ? (
            <>
              {skill.name}{'\u00a0· '}<span className="whitespace-nowrap">{whole(headline.value)} DPS</span>
            </>
          ) : damageReady ? (
            'No main-skill DPS in this code'
          ) : (
            'Reading damage…'
          )
        }
        chart={skill?.damageSplit.length ? <SplitBar parts={skill.damageSplit.map((p) => ({ type: p.type as DamageType, percent: p.percent }))} legend={false} /> : undefined}
        meta={[
          damageFailed ? <>Not graded, couldn&apos;t load monster data</> : null,
          notes.damage || uses ? (
            <>
              {notes.damage}
              {notes.damage && headline?.includesDot ? ', incl. damage over time' : ''}
              {notes.damage && uses ? ' · ' : ''}
              {uses ? (
                <>
                  Uses: <b>{uses}</b>
                </>
              ) : null}
            </>
          ) : null,
          crit.length ? (
            <>
              {crit.map(([k, v], i) => (
                <Fragment key={k}>
                  {i ? ' · ' : ''}
                  {k}: <b>{v}</b>
                </Fragment>
              ))}
            </>
          ) : null,
        ].filter((x) => x !== null)}
      />
    </div>
  )
}
