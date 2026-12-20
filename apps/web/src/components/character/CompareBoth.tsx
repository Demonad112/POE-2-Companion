'use client'

/**
 * Compare Both (B6): your character beside the reference build, from the two analyses already on the page. Rows come
 * from core's `buildComparison`; this only renders them. A difference shows only where both sides mean the same thing,
 * and reads as text as well as colour. Nothing here writes to either slot or to storage.
 */

import { buildComparison, type Analysis, type ComparedSide, type ComparisonRow } from '@poe2/core'
import { Detail } from '@/components/shared/Detail'
import { characterName } from '@/lib/characterName'
import type { DetailText } from '@/lib/detailMode'
import { fmt, fmtCompact } from '../ui'

const CAVEAT: DetailText = {
  basic: 'The reference may have different gear, level, skill or settings. A difference shows only where both sides measure the same thing.',
  pro: 'Each side keeps its own analysis: nothing is recalculated to make the two match. Resistances compare the value that applies in game, in percentage points; points over the cap show as uncapped context. Main-skill DPS is compared only when both sides use the same skill, source, Path of Building version and calculation settings (enemy, buffs, conditions); otherwise both values show without a difference. Level is context, not an upgrade. "Not reported" means that side’s data lacks the figure; "Not in this source" means its source cannot carry it.',
}

const MISSING_TEXT: Record<Exclude<ComparedSide['availability'], 'available'>, string> = {
  unavailable: 'Not reported',
  unsupported: 'Not in this source',
}

function value(row: ComparisonRow, s: ComparedSide): string {
  if (s.value === null) return MISSING_TEXT[s.availability as Exclude<ComparedSide['availability'], 'available'>]
  if (row.unit === 'percent') return `${fmt(s.value)}%`
  if (row.unit === 'dps') return fmtCompact(s.value)
  return fmt(s.value)
}

function deltaText(row: ComparisonRow): { text: string; tone: string } {
  if (row.status === 'missing') return { text: 'No difference: a side has no figure', tone: 'text-ink-mute' }
  if (row.status === 'notComparable') return { text: row.reason ?? 'Not comparable', tone: 'text-ink-mute' }
  const d = row.delta ?? 0
  const sign = d > 0 ? '+' : d < 0 ? '−' : '±'
  const abs = Math.abs(d)
  const num = row.unit === 'dps' ? fmtCompact(abs) : fmt(abs)
  const unit = row.unit === 'percent' ? ' pts' : row.unit === 'level' ? (abs === 1 ? ' level' : ' levels') : ''
  const base = `${sign}${num}${unit}`
  if (row.status === 'context') return { text: `${base} (context)`, tone: 'text-ink-dim' }
  if (d === 0) return { text: `${base}, even`, tone: 'text-ink-dim' }
  return d > 0 ? { text: `${base}, reference higher`, tone: 'text-warn' } : { text: `${base}, yours higher`, tone: 'text-good' }
}

function note(row: ComparisonRow): string | null {
  return row.status === 'compared' ? row.reason : null
}

function Cell({ row, s }: { row: ComparisonRow; s: ComparedSide }) {
  return (
    <>
      <span className={s.value === null ? 'text-ink-mute' : 'text-ink'}>{value(row, s)}</span>
      {s.context ? <span className="block text-[length:var(--fs-12)] text-ink-mute">{s.context}</span> : null}
    </>
  )
}

export function CompareBoth({ personal, reference }: { personal: Analysis; reference: Analysis }) {
  const rows = buildComparison(personal, reference)
  const mine = characterName(personal) || 'Your character'
  const theirs = characterName(reference) || 'Reference'
  return (
    <section data-testid="compare-both" aria-labelledby="compare-both-title" className="mt-2">
      <h2 id="compare-both-title" className="text-base font-semibold text-ink">
        Compare Both
      </h2>
      <p className="mt-1 max-w-prose text-[length:var(--fs-12)] leading-relaxed text-ink-mute">
        <Detail text={CAVEAT} />
      </p>

      {/* Desktop: one compact table. */}
      <div className="mt-3 hidden border border-line sm:block">
        <table className="tabular w-full text-sm">
          <thead className="border-b border-line bg-surface-sunken">
            <tr className="text-left text-xs text-ink-mute">
              <th scope="col" className="px-3 py-2 font-normal">
                Stat
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium text-ink-dim">
                {mine}
                <span className="block font-normal text-ink-mute">My Character</span>
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium text-ink-dim">
                {theirs}
                <span className="block font-normal text-ink-mute">Reference Build</span>
              </th>
              <th scope="col" className="px-3 py-2 text-right font-normal">
                Difference
                <span className="block">reference minus yours</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const d = deltaText(row)
              const extra = note(row)
              return (
                <tr key={row.metric} className="border-t border-line align-top first:border-t-0">
                  <th scope="row" className="px-3 py-1.5 text-left font-normal text-ink-dim">
                    {row.label}
                  </th>
                  <td className="px-3 py-1.5 text-right">
                    <Cell row={row} s={row.personal} />
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    <Cell row={row} s={row.reference} />
                  </td>
                  <td className={`max-w-[16rem] px-3 py-1.5 text-right ${d.tone}`}>
                    {d.text}
                    {extra ? <span className="block text-[length:var(--fs-12)] text-ink-mute">{extra}</span> : null}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Phone: stacked, labelled rows so nothing scrolls sideways or clips. */}
      <ul className="mt-3 divide-y divide-line border border-line sm:hidden" aria-label="Comparison">
        {rows.map((row) => {
          const d = deltaText(row)
          const extra = note(row)
          return (
            <li key={row.metric} className="px-3 py-2 text-sm">
              <p className="font-medium text-ink-dim">{row.label}</p>
              <dl className="tabular mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
                <dt className="text-xs text-ink-mute">Yours</dt>
                <dd className="min-w-0 break-words">
                  <Cell row={row} s={row.personal} />
                </dd>
                <dt className="text-xs text-ink-mute">Reference</dt>
                <dd className="min-w-0 break-words">
                  <Cell row={row} s={row.reference} />
                </dd>
                <dt className="text-xs text-ink-mute">Difference</dt>
                <dd className={`min-w-0 break-words ${d.tone}`}>
                  {d.text}
                  {extra ? <span className="block text-[length:var(--fs-12)] text-ink-mute">{extra}</span> : null}
                </dd>
              </dl>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
