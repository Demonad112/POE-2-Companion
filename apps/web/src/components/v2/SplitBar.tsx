'use client'

import { useFirstView } from '@/hooks/useFirstView'

export type DamageType = 'physical' | 'fire' | 'cold' | 'lightning' | 'chaos'
export type SplitPart = { type: DamageType; percent: number }

const NAME: Record<DamageType, string> = { physical: 'Physical', fire: 'Fire', cold: 'Cold', lightning: 'Lightning', chaos: 'Chaos' }

/** Parts with a share, largest first (ties keep their order). */
export const sortParts = (parts: readonly SplitPart[]): SplitPart[] =>
  parts.filter((p) => Number.isFinite(p.percent) && p.percent > 0).sort((a, b) => b.percent - a.percent)

const pct = (p: number) => `${Math.round(p)}%`

/**
 * Share of a whole by damage type, largest first. The percentages are always shown: as the dotted legend (with the
 * total at the right) by default, or with `legend={false}` as one compact meta line ("54% Lightning / 35% Cold"),
 * the grade-card form. The bar itself is a picture of those numbers, so it is hidden from assistive tech.
 */
export function SplitBar({ parts, total, legend = true }: { parts: readonly SplitPart[]; total?: string; legend?: boolean }) {
  const seen = useFirstView<HTMLDivElement>()
  const sorted = sortParts(parts)
  if (sorted.length === 0) return null
  return (
    <>
      <div className="split-bar" ref={seen} aria-hidden="true">
        {sorted.map((p) => (
          <span key={p.type} data-tone={p.type} style={{ flex: p.percent }} />
        ))}
      </div>
      {legend ? (
        <div className="split-legend">
          {sorted.map((p) => (
            <span key={p.type}>
              <i className="dot" style={{ background: `var(--dmg-${p.type})` }} aria-hidden="true" />
              {pct(p.percent)} {NAME[p.type]}
            </span>
          ))}
          {total ? <span className="total">{total}</span> : null}
        </div>
      ) : (
        <p className="grade-meta">
          {sorted.map((p) => `${pct(p.percent)} ${NAME[p.type]}`).join(' / ')}
          {total ? ` · ${total}` : null}
        </p>
      )}
    </>
  )
}
