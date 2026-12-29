'use client'

import { Button } from '@/components/shared/controls'
import { Detail } from '@/components/shared/Detail'
import { atlasClusters, memoryForks } from '@/data/atlasTree'
import { isShown } from '@/lib/visibleRows'
import type { DetailText } from '@/lib/detailMode'
import { useAtlasMap } from './AtlasMapContext'

const textOf = (row: { description: string; descriptionPro?: string }): DetailText => ({
  basic: row.description,
  ...(row.descriptionPro ? { pro: row.descriptionPro } : {}),
})

/** The reason to take a step: the same Basic/Pro copy its guide row shows. */
function reasonFor(kind: 'cluster' | 'fork', id: string): DetailText | null {
  if (kind === 'fork') {
    const fork = memoryForks.find((f) => f.id === id && isShown(f))
    return fork ? textOf(fork) : null
  }
  const c = atlasClusters.find((x) => x.id === id && isShown(x))
  return c ? textOf(c) : null
}

/**
 * Phones only (styles/atlas.css hides it from 721px up): the top of the list-first Atlas page. The next step, why to
 * take it, Prev / Next, an explicit Tick, and View in tree, which opens the full-screen map on that step.
 */
export function AtlasNextCard() {
  const { route, legs, current, currentIdx, isTaken, prev, next, tick, focus } = useAtlasMap()
  if (!current) return null
  const leg = legs.find((l) => l.stepId === current.id)?.leg
  const done = isTaken(current)
  const reason = reasonFor(current.kind, current.id)

  return (
    <section className="atlas-next" data-surface="data" aria-label="Next allocation" data-testid="atlas-next">
      <p className="atlas-next-eyebrow tabular">
        {done ? 'Ticked' : 'Next'} · {currentIdx + 1} of {route.length}
        {leg ? ` · leg ${leg}` : ''}
      </p>
      <h2 className="atlas-next-name">{current.name}</h2>
      {reason ? (
        <p className="atlas-next-reason">
          <Detail text={reason} />
        </p>
      ) : null}
      <div className="atlas-next-btns">
        <Button onClick={prev} disabled={currentIdx <= 0} aria-label="Prev step">
          ‹ Prev
        </Button>
        <Button variant={done ? 'secondary' : 'primary'} aria-pressed={done} onClick={tick} aria-label={`${done ? 'Ticked' : 'Tick'} ${current.name}`}>
          {done ? '✓ Ticked' : 'Tick'}
        </Button>
        <Button onClick={next} disabled={currentIdx >= route.length - 1} aria-label="Next step">
          Next ›
        </Button>
      </div>
      {current.treeNodes.length ? (
        <Button className="atlas-next-view" onClick={() => focus(current.treeNodes, current.name)}>
          View in tree
        </Button>
      ) : null}
    </section>
  )
}
