'use client'

/** The ready-made builds (Builds tab): each opens as a reference, so none of them ever touches the player's own character. */

import { closestFirst, type MatchTarget } from '@poe2/core'
import { Button } from '@/components/shared/controls'
import { ANALYZABLE_BUILDS, BUDGET_LABEL, buildClass, type AnalyzableBuild } from '@/lib/catalogBuilds'

/** The listed builds as a comparison target, closest to `mine` first. The loaded example's own build goes last: it is the same character. */
export function orderedBuilds(mine: MatchTarget | null, exampleId: string | null): AnalyzableBuild[] {
  const rows = ANALYZABLE_BUILDS.map((build) => ({ build, className: build.ascendancy ?? build.className, level: build.level }))
  const sorted = closestFirst(mine, rows).map((r) => r.build)
  return [...sorted.filter((b) => b.id !== exampleId), ...sorted.filter((b) => b.id === exampleId)]
}

export function BuildList({
  builds,
  busyId,
  onOpen,
}: {
  builds: readonly AnalyzableBuild[]
  busyId: string | null
  onOpen: (build: AnalyzableBuild, then: 'reference' | 'compare') => void
}) {
  return (
    <ul className="mt-3 divide-y divide-line border-y border-line" data-testid="build-list">
      {builds.map((b) => (
        <li key={b.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3" data-testid="build-row">
          <div className="min-w-0">
            <p className="font-medium text-ink">{b.name}</p>
            <p className="text-sm text-ink-dim">
              {[buildClass(b), `Lv ${b.level}`, b.budget ? BUDGET_LABEL[b.budget] : null].filter(Boolean).join(' · ')}
            </p>
          </div>
          <div className="flex gap-2">
            <Button aria-label={`Analyse ${b.name}`} disabled={busyId !== null} onClick={() => onOpen(b, 'reference')}>
              {busyId === b.id ? 'Opening…' : 'Analyse'}
            </Button>
            <Button aria-label={`Compare ${b.name}`} disabled={busyId !== null} onClick={() => onOpen(b, 'compare')}>
              Compare
            </Button>
          </div>
        </li>
      ))}
    </ul>
  )
}
