'use client'

/** Supporting cards: spare to trade (Gear). */

import { spareResistances, type Analysis } from '@poe2/core'
import { Diamond, cap } from './dmg'
import { Empty, fmt } from '../ui'
import { ProvenanceBadge } from '../shared/ProvenanceBadge'

/**
 * Resistances over cap. "Spare" is max(0, uncapped − cap), i.e. the existing overCap figure; labelled derived. One the
 * max hits put under cap is left out (HG1-10, `spareResistances`).
 */
function SpareToTrade({ analysis }: { analysis: Analysis }) {
  const spare = spareResistances(analysis.defense)
  return (
    <section aria-label="Spare to trade" className="flex min-w-0 flex-col">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="h3">Spare to trade</h3>
        <ProvenanceBadge label="derived" />
      </div>
      {spare.length ? (
        <ul className="mt-3 grid grid-cols-2 gap-3 min-[621px]:grid-cols-4">
          {spare.map((r) => (
            <li key={r.type} className="border border-line border-l-[3px] border-l-warn bg-sunken/65 px-3.5 py-3">
              <span className="flex items-center gap-2">
                <Diamond type={r.type} />
                <span className="serif-label">{cap(r.type)}</span>
              </span>
              <span className="tabular mt-2 block font-mono text-3xl leading-none text-ink">+{fmt(r.overCap)}</span>
              <span className="mt-1.5 block font-mono text-sm text-warn">over cap</span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>No resistance is over its cap, so nothing is spare.</Empty>
      )}
      <p className="mt-auto pt-3 text-xs leading-relaxed text-ink-mute">
        Over-cap points only buffer against map mods that lower resistance. Check every resistance before you trade any away.
      </p>
    </section>
  )
}

/** Spare to trade, as its own card (Gear tab). */
export function SpareToTradeCard({ analysis }: { analysis: Analysis }) {
  return (
    <div data-surface="data" className="card">
      <SpareToTrade analysis={analysis} />
    </div>
  )
}
