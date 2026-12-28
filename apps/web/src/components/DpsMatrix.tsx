'use client'

/**
 * The Damage tab's skill panels (Phase C, DESIGN.md "Split damage bar").
 *
 * C1: the primary skill leads. Its name large in gold, the split in plain words and how fast a hard rare dies (both
 * from core), its hit DPS large in mono, a tall split bar with an inline legend, and three stat tiles.
 * C2: every other skill as one compact row, its bar split by damage type and scaled to the primary; a gold bar only
 * when the code carries no split for it, and the row says so. Each skill is listed once.
 */

import { useSay } from '@/lib/characterSlot'
import { critMultiplierText } from '@/lib/crit'
import { useState, type CSSProperties } from 'react'
import { SPLIT_MINOR_BELOW, SPLIT_ORDER, USE_RATE_LABELS, describePobConfig, headlineDps, killLine, mainSkillDps, skillsFromPobCalc, splitLead, type DamageAxis, type DpsSummary, type PobConfig, type SkillDamage } from '@poe2/core'
import { Empty, Tag, fmt, fmtCompact } from './ui'
import { Diamond, cap } from './character/dmg'
import { useFirstView } from '@/hooks/useFirstView'
import '@/styles/bars.css'
import '@/styles/damage.css'

const pct = (n: number): string => `${Number.isInteger(n) ? n : n.toFixed(1).replace(/\.0$/, '')}%`

function orderedSplit(skill: SkillDamage) {
  const split = skill.damageSplit.length ? skill.damageSplit : skill.dotSplit
  return [...split].filter((s) => s.percent > 0).sort((a, b) => SPLIT_ORDER.indexOf(a.type) - SPLIT_ORDER.indexOf(b.type))
}

/** The figure a row shows and its bar scales by: hit DPS, as the Overview's "Main skill DPS" (A2). */
const shown = (s: SkillDamage) => headlineDps(s)?.value ?? 0

/** Where a skill's figure and split came from, as the label under its bar. */
function sourceOf(s: SkillDamage, hasSplit: boolean): string | null {
  if (!hasSplit) return 'no split in code'
  if (s.provenance === 'estimate') return '≈ est.'
  if (s.provenance === 'pob-calc' || s.splitProvenance === 'pob-calc') return 'PoB calc'
  return null
}

/**
 * C1: the tall split bar, its percentages and type names set over the segments they label. A segment under
 * SPLIT_MINOR_BELOW shows its diamond and, where the segment is wide enough, its percentage; its name is in the note.
 */
function PrimarySplit({ skill, estMixBelow, calculating }: { skill: SkillDamage; estMixBelow: boolean; calculating: boolean }) {
  const ordered = orderedSplit(skill)
  if (!ordered.length) {
    return (
      <p className="text-sm text-ink-mute" data-no-split>
        {calculating
          ? 'Calculating the damage split…'
          : skill.provenance !== 'pob-export'
          ? 'Damage split unknown.'
          : estMixBelow
            ? 'The code carries no damage split for this skill; see the ≈ est. mix under Damage per skill.'
            : 'The code carries no damage split for this skill.'}
      </p>
    )
  }
  const text = ordered.map((s) => `${cap(s.type)} ${pct(s.percent)}`).join(', ')
  const { minor } = splitLead(ordered)
  const fromCalc = skill.splitProvenance === 'pob-calc' || skill.provenance === 'pob-calc'
  const note = [minor, fromCalc ? 'Split from PoB calc.' : null].filter(Boolean).join(' ')
  return (
    <div className="flex flex-col" data-primary-split>
      <div className="dm-legend" aria-hidden>
        {ordered.map((s) => {
          const named = s.percent >= SPLIT_MINOR_BELOW
          return (
            <div key={s.type} className="dm-seg" style={{ width: `${s.percent}%` }} data-minor={named ? undefined : ''} data-seg={s.type}>
              {/* A small segment keeps its percentage over it where it fits (damage.css); the note below names it too. */}
              <span className="dm-seg-pct">{pct(s.percent)}</span>
              <span className="dm-seg-name">
                <Diamond type={s.type} />
                {named ? <span>{cap(s.type)}</span> : null}
              </span>
            </div>
          )
        })}
      </div>
      <div role="img" aria-label={`Damage split: ${text}`} className="etrough dm-tall">
        <span className="ewell">
          <span className="egrow flex h-full w-full gap-px">
            {ordered.map((s) => (
              <span key={s.type} className="efill" data-dmg={s.type} style={{ width: `${s.percent}%` }} />
            ))}
          </span>
        </span>
      </div>
      {note ? <p className="mt-2 text-xs text-ink-mute">{note}</p> : null}
    </div>
  )
}

function Mini({ label, value, sub, title }: { label: string; value: string; sub?: string | null; title?: string }) {
  return (
    <div className="min-w-0 rounded-md border border-line bg-sunken/80 px-3.5 py-3">
      <div className="label-metric">{label}</div>
      <div title={title} className="tabular mt-1.5 text-[length:var(--fs-22)] leading-none font-medium text-ink">
        {value}
      </div>
      {sub ? <div className="tabular mt-1.5 text-xs text-ink-mute">{sub}</div> : null}
    </div>
  )
}

/** C1: the primary skill, first and largest on the tab. */
function Primary({ skill, dps, damage, source, estMixBelow, calculating }: { skill: SkillDamage; dps: DpsSummary; damage: DamageAxis | null; source: string; estMixBelow: boolean; calculating: boolean }) {
  const say = useSay()
  const seen = useFirstView<HTMLDivElement>()
  const said = [splitLead(orderedSplit(skill)).lead, killLine(damage)].filter(Boolean).join(' ')
  const hit = mainSkillDps(dps)
  return (
    <section data-surface="data" className="card dm-primary" aria-labelledby="dm-primary-title" data-primary-skill>
      <div className="dm-head">
        <div className="dm-say">
          <h3 id="dm-primary-title" className="dm-name text-gradient-gold">
            {skill.name}
          </h3>
          {said ? <p className="dm-lead">{said}</p> : null}
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-ink-mute">{say('Your primary skill.')}</span>
            <Tag tone="accent">{source}</Tag>
          </div>
        </div>
        <div className="dm-hit">
          <span className="label-metric">Hit DPS</span>
          <span className="dm-hit-value tabular">{hit === null ? 'not reported' : fmt(hit)}</span>
          {skill.useRates ? (
            <span className="tabular text-xs text-ink-mute">
              {fmt(skill.useRates.perUse)} {USE_RATE_LABELS.perUse}, {fmt(skill.useRates.continuous)} {USE_RATE_LABELS.continuous}
            </span>
          ) : null}
        </div>
      </div>
      <div ref={seen}>
        <PrimarySplit skill={skill} estMixBelow={estMixBelow} calculating={calculating} />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Mini label="Damage over time" value={skill.dotDps ? fmtCompact(skill.dotDps) : 'none'} title={skill.dotDps ? fmt(skill.dotDps) : undefined} />
        <Mini label="Hits per second" value={skill.rate !== null ? skill.rate.toFixed(2) : '—'} sub={skill.hitRate !== null ? `×${skill.hitRate.toFixed(2)} of uses land` : null} />
        <Mini label="Crit chance" value={skill.critChance !== null ? `${skill.critChance.toFixed(1)}%` : '—'} sub={critMultiplierText(skill) !== null ? `${critMultiplierText(skill)} crit damage` : null} />
      </div>
    </section>
  )
}

/** C2: one compact row per other skill, its bar scaled to the primary. */
function SkillRow({ s, top, total }: { s: SkillDamage; top: number; total: number }) {
  const split = orderedSplit(s)
  const share = total > 0 ? (shown(s) / total) * 100 : null
  const width = top > 0 ? Math.max(0.5, Math.min(100, (shown(s) / top) * 100)) : 0
  const meta = [
    share !== null ? `${pct(Math.round(share * 10) / 10)} of listed` : null,
    s.isDotOnly ? 'damage over time only' : null,
    sourceOf(s, split.length > 0),
  ].filter(Boolean)
  return (
    <li className="drow dm-row" data-skill={s.name}>
      <span className="serif-label dm-row-name">{s.name}</span>
      <span aria-hidden className="etrough dm-row-bar" data-size="sm">
        <span className="ewell">
          <span className="egrow flex h-full gap-px" style={{ width: `${width}%` } as CSSProperties}>
            {split.length ? (
              split.map((d) => <span key={d.type} className="efill" data-dmg={d.type} style={{ width: `${d.percent}%` }} />)
            ) : (
              <span className="efill w-full" data-dmg="accent" />
            )}
          </span>
        </span>
      </span>
      <span className="eplate tabular dm-row-value">{fmt(Math.round(shown(s)))}</span>
      {meta.length || s.useRates ? (
        <span className="dm-row-meta">
          {meta.length ? <span className="block">{cap(meta.join(', '))}</span> : null}
          {s.useRates ? (
            <span className="tabular block">
              {fmt(s.useRates.perUse)} {USE_RATE_LABELS.perUse}, {fmt(s.useRates.continuous)} {USE_RATE_LABELS.continuous}
            </span>
          ) : null}
        </span>
      ) : null}
    </li>
  )
}

/**
 * What the numbers above were computed under.
 *
 * Rendered only when poe.ninja and Path of Building agree on the damage figure,
 * because that agreement is what makes PoB's saved configuration a description
 * of the number on screen rather than of a different one.
 */
function ConfigCaveat({ config, applies }: { config: PobConfig | null; applies: boolean }) {
  if (!config || !applies || config.inputCount === 0) return null
  return (
    <div className="rounded-md border border-line bg-sunken px-3 py-2.5">
      <p className="text-xs leading-relaxed text-ink-dim">{describePobConfig(config)}</p>
      {!config.versusBoss ? <p className="mt-1 text-xs leading-relaxed text-warn">Not a single-target number, so don&apos;t judge boss readiness on it.</p> : null}
    </div>
  )
}

export function DpsMatrix({
  dps,
  pobConfig = null,
  configApplies = false,
  damage = null,
  estMixBelow = false,
  calculating = false,
}: {
  dps: DpsSummary
  /** The configuration the attached Path of Building export was saved with. */
  pobConfig?: PobConfig | null
  /** Whether poe.ninja and PoB agree this is the same number. */
  configApplies?: boolean
  /** The damage axis, for how fast a hard rare dies under the primary skill. */
  damage?: DamageAxis | null
  /** Whether the "≈ est." list below shows the main skill's mix, so a primary without a split can point at it. */
  estMixBelow?: boolean
  /** While PoB's engine is still working: what the code lacks may be about to arrive, so nothing is called missing yet. */
  calculating?: boolean
}) {
  const say = useSay()
  const [showAll, setShowAll] = useState(false)
  const seen = useFirstView<HTMLUListElement>()

  if (dps.unresolved) {
    return (
      <section data-surface="data" className="card" aria-label="Damage per skill">
        <h3 className="h3">Damage</h3>
        <Empty>{dps.unresolved}</Empty>
      </section>
    )
  }

  const primary = dps.primary
  const listed = showAll ? dps.skills : dps.hitSkills
  const others = listed.filter((s) => s.name !== primary?.name)
  const hidden = dps.skills.length - dps.hitSkills.length
  const top = primary ? shown(primary) : Math.max(0, ...others.map(shown))
  const total = listed.reduce((a, s) => a + shown(s), 0)
  const fromCode = dps.provenance === 'pob-export'
  const anyCalc = skillsFromPobCalc(dps)
  const source = !fromCode ? 'Read from poe.ninja' : primary?.provenance === 'pob-calc' ? 'PoB calc' : 'Read from code'
  const where = !fromCode
    ? 'Read from poe.ninja, not recalculated.'
    : anyCalc
      ? say('Main skill read from your PoB code; others calculated by PoB.')
      : say('Read from your PoB code, not recalculated.')
  const goldBars = others.some((s) => orderedSplit(s).length === 0)

  return (
    <>
      {primary ? <Primary skill={primary} dps={dps} damage={damage} source={source} estMixBelow={estMixBelow} calculating={calculating} /> : null}
      <section data-surface="data" className="card dm-others" aria-labelledby="dm-others-title">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h3 id="dm-others-title" className="h3 flex-1">
            {primary ? say('Your other skills') : 'Damage'}
          </h3>
          {primary && others.length ? <span className="text-sm text-ink-dim">Scaled against {primary.name}. Each skill listed once.</span> : null}
        </div>
        {others.length ? (
          <ul ref={seen} className="mt-3">
            {others.map((s) => (
              <SkillRow key={s.name} s={s} top={top} total={total} />
            ))}
          </ul>
        ) : (
          // The list under it can still name other skills it couldn't estimate (C8).
          <p className="mt-3 text-sm text-ink-mute">
            {calculating
              ? `Calculating ${primary ? 'the other' : 'your'} skills…`
              : primary
                ? 'The code gives no damage number for another skill.'
                : 'The code gives no hit damage for any skill.'}
          </p>
        )}

        {hidden > 0 ? (
          <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-2 min-h-11 text-sm text-accent underline underline-offset-2">
            {showAll ? 'Show attacking skills only' : `Show ${hidden} buff or herald skill${hidden === 1 ? '' : 's'} (damage over time only)`}
          </button>
        ) : null}

        <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
          <ConfigCaveat config={pobConfig} applies={configApplies} />
          <p className="text-sm leading-relaxed text-ink-dim">
            {where}
            {goldBars ? ' Gold bars: the code carries no damage split for that skill.' : ''}
          </p>
          <p className="text-xs leading-relaxed text-ink-mute">
            Charge-up skills show a hit rate below 1, so only that share of uses land. Buff and herald skills show 0 hit DPS by design.
          </p>
        </div>
      </section>
    </>
  )
}
