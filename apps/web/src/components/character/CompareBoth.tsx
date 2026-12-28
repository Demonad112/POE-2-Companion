'use client'

/**
 * Your character beside an open build (B6), from the two analyses already on the page. Rows, their order and the
 * opening sentence come from core (`buildComparison`, `rankComparison`, `comparisonVerdict`); this only renders them. A
 * difference shows only where both sides mean the same thing, and reads as text as well as colour. Nothing here writes
 * to either slot or to storage.
 */

import { Fragment, useMemo } from 'react'
import { buildComparison, comparisonVerdict, defenceAxis, rankComparison, type Analysis, type ComparedSide, type ComparisonGroup, type ComparisonRow } from '@poe2/core'
import { Detail } from '@/components/shared/Detail'
import type { DetailText } from '@/lib/detailMode'
import { useDamageAxis } from '@/lib/useDamageAxis'
import { useGearReview } from '@/lib/useGearReview'
import { useModTiers, type ModTiersState } from '@/lib/useModTiers'
import { useSupportCatalog, type SupportCatalogState } from '@/lib/useSupportCatalog'
import { GradeMark } from '@/components/v2'
import { fmt } from '../ui'

const CAVEAT: DetailText = {
  basic: 'The build may have different gear, level, skill or settings. A difference shows only where both sides measure the same thing.',
  pro: 'Each side keeps its own analysis: nothing is recalculated to make the two match. Rows are ranked by size of gap: a figure’s share of the larger side, or for a resistance the damage it lets through. Resistances compare the value that applies in game, in percentage points; points over the cap show as uncapped context. Main skill DPS is compared only when both sides use the same skill, source, Path of Building version and calculation settings (enemy, buffs, conditions); otherwise both values show without a difference. Level is context, not an upgrade. "Not reported" means that side’s data lacks the figure; "Not in this source" means its source cannot carry it.',
}

const GROUP_TITLE: Record<ComparisonGroup, string> = { outcome: 'What decides a fight', source: 'Where it comes from' }

const MISSING_TEXT: Record<Exclude<ComparedSide['availability'], 'available'>, string> = {
  unavailable: 'Not reported',
  unsupported: 'Not in this source',
}

function value(row: ComparisonRow, s: ComparedSide): string {
  if (s.value === null) return MISSING_TEXT[s.availability as Exclude<ComparedSide['availability'], 'available'>]
  return row.unit === 'percent' ? `${fmt(s.value)}%` : fmt(s.value)
}

/** The figure and the word that goes with it, so the colour is never the only sign. */
function gap(row: ComparisonRow): { figure: string; word: string; tone: string } {
  if (row.status === 'missing' || row.status === 'notComparable') return { figure: '—', word: 'not compared', tone: 'text-ink-mute' }
  const d = row.delta ?? 0
  const unit = row.unit === 'percent' ? ' pts' : ''
  const figure = `${d > 0 ? '+' : d < 0 ? '−' : '±'}${fmt(Math.abs(d))}${unit}`
  if (row.status === 'context') return { figure, word: `${Math.abs(d) === 1 ? 'level' : 'levels'} (context)`, tone: 'text-ink-dim' }
  if (d === 0) return { figure, word: 'even', tone: 'text-ink-dim' }
  // Armour or energy shield alone is a style of defence, so only an outcome is coloured as ahead or behind.
  const tone = row.group === 'source' ? 'text-ink-dim' : d > 0 ? 'text-warn' : 'text-good'
  return { figure, word: d > 0 ? 'build higher' : 'yours higher', tone }
}

/** What qualifies the figures: uncapped resistance, the hit's type, the skill, and why a difference is withheld. */
function note(row: ComparisonRow): string | null {
  const { personal: p, reference: r } = row
  const same = p.context !== null && p.context === r.context
  const parts = same
    ? [`Both ${p.context}`]
    : [p.context !== null ? `Yours: ${p.context}` : null, r.context !== null ? `Build: ${r.context}` : null]
  const text = parts.filter(Boolean).join('. ')
  const reason = row.status === 'context' ? null : row.reason
  return [text ? `${text}.` : null, reason].filter(Boolean).join(' ') || null
}

const YOURS = 'bg-accent'
const BUILD = 'bg-ink-dim'

function Bars({ bars }: { bars: NonNullable<ComparisonRow['bars']> }) {
  return (
    <span className="mt-1.5 grid gap-1" aria-hidden="true" data-compare-bars>
      {([[YOURS, bars.personal], [BUILD, bars.reference]] as const).map(([tone, width]) => (
        <span key={tone} className="block h-1 overflow-hidden rounded-full bg-[var(--meter-track)]">
          <span className={`block h-full rounded-full ${tone}`} style={{ width: `${width}%` }} />
        </span>
      ))}
    </span>
  )
}

function Key({ tone }: { tone: string }) {
  return <span aria-hidden="true" className={`mr-1.5 inline-block h-1 w-3 rounded-full align-middle ${tone}`} />
}

function useGrades(analysis: Analysis, tiers: ModTiersState, catalog: SupportCatalogState) {
  const defence = useMemo(() => defenceAxis(analysis.assessment, analysis.defense, analysis.identity.level).letter, [analysis])
  const { review, ready } = useGearReview(analysis, tiers, catalog)
  const { axis } = useDamageAxis(analysis)
  return { Defence: defence, Gear: ready ? (review?.axis.grade ?? null) : null, Damage: axis?.letter ?? null }
}

/** Under 360px the label and its bars take their own line, with the three figures under them, so nothing runs off the screen. */
const NARROW_BLOCK = 'max-[360px]:block'
const NARROW_ROW = 'max-[360px]:grid max-[360px]:grid-cols-3'
const FIGURE = 'py-2 pl-2 text-right max-[360px]:pt-0 sm:pl-6'

const isMonk = (a: Analysis) => a.identity.className === 'Martial Artist'

export function CompareBoth({ personal, reference, mine, theirs }: { personal: Analysis; reference: Analysis; mine: string; theirs: string }) {
  const { rows, said } = useMemo(() => {
    const all = buildComparison(personal, reference)
    return { rows: rankComparison(all), said: comparisonVerdict(all) }
  }, [personal, reference])
  const tiers = useModTiers(true, false, isMonk(personal) || isMonk(reference))
  const catalog = useSupportCatalog(true)
  const yours = useGrades(personal, tiers, catalog)
  const build = useGrades(reference, tiers, catalog)
  return (
    <section data-testid="compare-both" data-surface="data" aria-labelledby="compare-both-title" className="card mt-2 px-3 sm:px-6">
      <h2 id="compare-both-title" className="text-sm font-medium break-words text-ink-dim">
        {mine} and {theirs}
      </h2>
      <p className="title-sentence mt-1 text-lg text-ink" data-testid="compare-verdict">
        {said.text}
      </p>
      {said.detail ? <p className="mt-1 text-sm text-ink-dim">{said.detail}</p> : null}

      <dl className="mt-3 grid grid-cols-3 gap-2" data-testid="compare-grades">
        {(['Defence', 'Gear', 'Damage'] as const).map((axis) => (
          <div key={axis} className="min-w-0 rounded-md border border-line px-2 py-1.5 sm:px-3">
            <dt className="text-xs text-ink-mute">{axis} grade</dt>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
              {([['You', yours[axis]], ['Build', build[axis]]] as const).map(([side, letter]) => (
                <dd key={side} className="grid justify-items-center text-xs text-ink-dim">
                  {side} <GradeMark letter={letter} />
                </dd>
              ))}
            </div>
          </div>
        ))}
      </dl>

      <table className={`mt-3 w-full text-sm tabular-nums ${NARROW_BLOCK}`}>
        <thead className={NARROW_BLOCK}>
          <tr className={`text-left text-xs text-ink-mute ${NARROW_ROW}`}>
            <th scope="col" className="py-2 font-normal max-[360px]:sr-only">
              Stat
            </th>
            <th scope="col" className="py-2 pl-2 text-right font-normal sm:pl-6">
              <Key tone={YOURS} />
              You
            </th>
            <th scope="col" className="py-2 pl-2 text-right font-normal sm:pl-6">
              <Key tone={BUILD} />
              Build
            </th>
            <th scope="col" className="py-2 pl-2 text-right font-normal sm:pl-6">
              Gap
            </th>
          </tr>
        </thead>
        {(['outcome', 'source'] as const).map((group) => (
          <tbody key={group} className={NARROW_BLOCK}>
            <tr className={`border-t border-line-strong ${NARROW_BLOCK}`}>
              <th scope="colgroup" colSpan={4} className={`pt-3 pb-1 text-left text-sm font-semibold text-ink ${NARROW_BLOCK}`}>
                {GROUP_TITLE[group]}
              </th>
            </tr>
            {rows
              .filter((row) => row.group === group)
              .map((row, i) => {
                const g = gap(row)
                const extra = note(row)
                const edge = i ? 'border-t border-line' : ''
                return (
                  <Fragment key={row.metric}>
                    <tr className={`align-top ${edge} ${NARROW_ROW}`} data-metric={row.metric}>
                      <th scope="row" className="w-1/2 py-2 text-left font-normal text-ink-dim max-[360px]:col-span-3 max-[360px]:w-full">
                        {row.label}
                        {row.bars ? <Bars bars={row.bars} /> : null}
                      </th>
                      {[row.personal, row.reference].map((s, side) => (
                        <td key={side} className={`${FIGURE} ${s.value === null ? 'text-xs text-ink-mute' : 'text-ink'}`}>
                          {value(row, s)}
                        </td>
                      ))}
                      <td className={`${FIGURE} ${g.tone}`}>
                        {g.figure}
                        <span className="block text-xs min-[390px]:whitespace-nowrap">{g.word}</span>
                      </td>
                    </tr>
                    {extra ? (
                      <tr className={NARROW_BLOCK}>
                        <td colSpan={4} className={`pb-2 text-xs text-ink-mute ${NARROW_BLOCK}`}>
                          {extra}
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                )
              })}
          </tbody>
        ))}
      </table>

      <div className="mt-3 border-t border-line pt-3">
        <p className="max-w-prose text-xs leading-relaxed text-ink-mute">
          <Detail text={CAVEAT} />
        </p>
      </div>
    </section>
  )
}
