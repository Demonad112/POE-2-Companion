'use client'

/**
 * The Relic slot grid: the whole kit at a glance. The first ranked item gets a gold frame and the one "Replace first"
 * strip (CHAR-15); the rest keep a quiet number, and items with nothing to improve (fine, or unique) are muted. Choosing a tile opens
 * that item's card in the list below, which is the one source of detail. One line under the grid says why for the
 * first; the full why sits behind Pro detail.
 */

import type { EquippedItem, ItemAnalysis, ReplacementPriority } from '@poe2/core'
import { ProOnly } from '@/components/shared/ProToggle'
import { BUILDER_SLOTS, tierSummary } from '@poe2/core'

const BUILDABLE = new Set(BUILDER_SLOTS.map((b) => b.slotId))

/** Slots the grid shows, in the order unranked tiles follow the ranked ones (the old paper-doll reading order). */
const SLOT_ORDER = [7, 15, 1, 4, 3, 6, 16, 8, 9, 2, 11, 5]

/**
 * Tiles in reading order (B1-8): ranked items by rank (1, 2, 3 …), then the rest in slot order. The old paper-doll
 * areas left a hole beside the amulet when a two-hander emptied the off hand, and read ranks out of order.
 */
export function gridOrder<T extends Pick<EquippedItem, 'slotId' | 'active'>>(items: T[], rows: Pick<ReplacementPriority, 'slotId'>[]): T[] {
  const rank = new Map(rows.map((r, i) => [r.slotId, i]))
  const key = (i: T) => rank.get(i.slotId) ?? rows.length + SLOT_ORDER.indexOf(i.slotId)
  return items.filter((i) => i.active && SLOT_ORDER.includes(i.slotId)).sort((a, b) => key(a) - key(b))
}

const RARITY_EDGE: Record<string, string> = {
  Unique: 'var(--dmg-fire)',
  Rare: 'var(--accent)',
  Magic: 'var(--dmg-cold)',
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** One caddy line: "Skull Song: 3 lines below T1, 1 needs a new base". Counts only; nothing is guessed. */
export function whyLine(a: ItemAnalysis | undefined, r: ReplacementPriority): string {
  const { top, of } = a ? tierSummary(a) : { top: 0, of: 0 }
  const parts: string[] = []
  if (r.swapLines.length) parts.push(`${plural(r.swapLines.length, 'line')} to swap`)
  if (of - top > 0) parts.push(`${plural(of - top, 'line')} below T1`)
  if (r.needsNewBase.length) parts.push(`${r.needsNewBase.length} ${r.needsNewBase.length === 1 ? 'needs' : 'need'} a new base`)
  const overCap = r.wasted.filter((w) => !r.swapLines.includes(w.text)).length
  if (overCap) parts.push(`${overCap} over cap`)
  if (r.openSlots) parts.push(`${plural(r.openSlots, 'open slot')}`)
  if (r.corrupted) parts.push('corrupted')
  return `${r.itemName}: ${parts.join(', ') || 'worth a look'}`
}

export function GearSlotGrid({
  items,
  rows,
  analyses,
  onPick,
  onBuild,
}: {
  items: EquippedItem[]
  rows: ReplacementPriority[]
  analyses: Map<number, ItemAnalysis>
  onPick: (slotId: number) => void
  /** Opens the item builder; armour and jewellery tiles open it, every other tile keeps `onPick`. */
  onBuild?: (slotId: number) => void
}) {
  const placed = gridOrder(items, rows)
  if (!placed.length) return null
  const rank = new Map(rows.map((r, i) => [r.slotId, i]))
  const first = rows[0]

  return (
    <div className="relic-grid-wrap">
      <ul className="relic-grid" aria-label="Equipped items">
        {placed.map((i) => {
          const n = rank.get(i.slotId)
          const ranked = n !== undefined
          const style = { '--edge': RARITY_EDGE[i.rarity] ?? 'var(--ink-mute)' } as React.CSSProperties
          const inner = (
            <>
              <span className="relic-slot-label">{i.slotLabel}</span>
              <span className="relic-slot-name">{i.name || i.baseType}</span>
              {ranked ? (
                <span className="relic-notch" data-quiet={n > 0 || undefined} aria-label={`Worth replacing, number ${n + 1}`}>
                  {n + 1}
                </span>
              ) : null}
              {n === 0 ? <span className="relic-strip">Replace first</span> : null}
            </>
          )
          return (
            <li key={i.slotId}>
              {onBuild && BUILDABLE.has(i.slotId) ? (
                <button type="button" className="relic-slot" data-top={n === 0 || undefined} style={style} aria-haspopup="dialog" data-testid={`relic-slot-${i.slotId}`} onClick={() => onBuild(i.slotId)}>
                  {inner}
                </button>
              ) : ranked ? (
                <button type="button" className="relic-slot" data-top={n === 0 || undefined} style={style} onClick={() => onPick(i.slotId)}>
                  {inner}
                </button>
              ) : (
                <div className="relic-slot" data-muted style={style}>
                  {inner}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {first ? (
        <div className="relic-why">
          <p>{whyLine(analyses.get(first.slotId), first)}</p>
          <ProOnly>
            <ul className="gear-reasons flex-col" aria-label="Full reasons">
              {first.reasons.map((x) => (
                <li key={x}>{`${first.itemName}: ${x}`}</li>
              ))}
              {Object.entries(first.removalCost).map(([t, v]) => (
                <li key={`rm-${t}`}>{`${first.itemName}: removing it costs ${Math.ceil(v)}% ${t} resistance`}</li>
              ))}
            </ul>
          </ProOnly>
        </div>
      ) : null}
    </div>
  )
}
