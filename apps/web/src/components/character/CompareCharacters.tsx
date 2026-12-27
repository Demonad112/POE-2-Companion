'use client'

/**
 * Your character beside one you imported before, figure by figure. The other side is a snapshot saved in this browser,
 * so it is as of its last import, and says so. A build open beside you compares as a full analysis instead (CompareBoth).
 */

import { compareSnapshots, type CharacterSnapshot } from '@poe2/core'
import { fmt } from '../ui'

const when = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
const PERCENT = new Set(['fire', 'cold', 'lightning', 'chaos'])

export function CompareCharacters({
  mine,
  theirs,
  mineName,
  theirName,
}: {
  mine: CharacterSnapshot
  theirs: CharacterSnapshot
  mineName: string
  theirName: string
}) {
  return (
    <section data-testid="compare-saved" data-surface="data" aria-labelledby="compare-saved-title" className="card mt-2 px-3 sm:px-6">
      <h2 id="compare-saved-title" className="text-base font-semibold text-ink">
        {mineName} and {theirName}
      </h2>
      <p className="mt-1 text-sm text-ink-dim">Saved characters compare as of their last import.</p>
      <div className="mt-3">
        <table className="w-full text-sm tabular-nums">
          <thead className="border-b border-line-strong">
            <tr className="text-left text-xs text-ink-mute">
              <th scope="col" className="px-2 py-2 font-normal">
                Stat
              </th>
              <th scope="col" className="px-2 py-2 text-right font-medium break-words text-ink-dim">
                {mineName}
                <span className="block font-normal text-ink-mute">Now</span>
              </th>
              <th scope="col" className="px-2 py-2 text-right font-medium break-words text-ink-dim">
                {theirName}
                <span className="block font-normal text-ink-mute">{when(theirs.at)}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {compareSnapshots(mine, theirs).map((row) => {
              const unit = PERCENT.has(row.metric) ? '%' : ''
              const cell = (v: number | null, side: 'a' | 'b') => (
                <td className={`px-2 py-2 text-right ${row.ahead === side ? 'font-semibold text-ink' : 'text-ink-dim'}`}>
                  {v === null ? '—' : `${fmt(v)}${unit}`}
                </td>
              )
              return (
                <tr key={row.metric} className="border-t border-line first:border-t-0">
                  <th scope="row" className="px-2 py-2 text-left font-normal text-ink-mute">
                    {row.label}
                  </th>
                  {cell(row.a, 'a')}
                  {cell(row.b, 'b')}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-mute">
        Higher is better on every row; the stronger figure is in bold. &ldquo;—&rdquo; means that side has no figure.
      </p>
    </section>
  )
}
