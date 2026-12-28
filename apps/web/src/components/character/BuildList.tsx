'use client'

/** The ready-made builds (Builds tab): each opens as a reference, so none of them ever touches the player's own character. */

import { belowEndgame, closestFirst, type MatchTarget } from '@poe2/core'
import { Button } from '@/components/shared/controls'
import { GradeMark } from '@/components/v2'
import { BUILD_FIGURES, type BuildFigures } from '@/data/buildFigures'
import { ANALYZABLE_BUILDS, BUDGET_LABEL, buildClass, type AnalyzableBuild } from '@/lib/catalogBuilds'

/** The listed builds as a comparison target, closest to `mine` first. The loaded example's own build goes last: it is the same character. */
export function orderedBuilds(mine: MatchTarget | null, exampleId: string | null): AnalyzableBuild[] {
  const rows = ANALYZABLE_BUILDS.map((build) => ({ build, className: build.ascendancy ?? build.className, level: build.level }))
  const sorted = closestFirst(mine, rows).map((r) => r.build)
  return [...sorted.filter((b) => b.id !== exampleId), ...sorted.filter((b) => b.id === exampleId)]
}

const GRADES = [
  ['Defence', 'defence'],
  ['Gear', 'gear'],
  ['Damage', 'damage'],
] as const

function Grades({ figures }: { figures: BuildFigures }) {
  return (
    <dl className="flex flex-wrap gap-x-4 gap-y-1">
      {GRADES.map(([label, axis]) => (
        <div key={axis} className="flex flex-row-reverse items-center gap-1.5 text-sm text-ink-dim">
          <dt>{label}</dt>
          <dd>
            <GradeMark letter={figures[axis]} size="sm" />
          </dd>
        </div>
      ))}
    </dl>
  )
}

function mainSkillText(f: BuildFigures): string {
  if (f.mainSkill === null) return 'none with a damage figure in this code, so damage isn’t graded here.'
  if (f.dps !== null) return `${f.mainSkill}, ${f.dps.toLocaleString('en-US')} DPS`
  return f.dotOnly ? `${f.mainSkill}, damage over time only. The damage grade counts hits.` : f.mainSkill
}

function Facts({ figures: f }: { figures: BuildFigures }) {
  return (
    <dl className="grid gap-y-0.5 text-sm text-ink tabular-nums">
      <div>
        <dt className="inline text-ink-mute">Main skill</dt>{' '}
        <dd className="inline">
          {mainSkillText(f)}
        </dd>
      </div>
      <div>
        <dt className="inline text-ink-mute">Largest hit survived</dt>{' '}
        <dd className="inline">
          {f.hit.toLocaleString('en-US')} {f.hitType}
        </dd>
      </div>
    </dl>
  )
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
      {builds.map((b) => {
        const figures = BUILD_FIGURES[b.id]
        return (
          <li
            key={b.id}
            className="grid gap-x-6 gap-y-2 py-4 min-[981px]:grid-cols-[minmax(0,1fr)_auto_auto] min-[981px]:items-center"
            data-testid="build-row"
          >
            <div className="min-w-0">
              <p className="font-medium text-ink">{b.name}</p>
              <p className="text-sm text-ink-dim">
                {[buildClass(b), `Lv ${b.level}`, b.budget ? BUDGET_LABEL[b.budget] : null, belowEndgame(b.level) ? 'grades on the endgame scale' : null]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
            {figures ? (
              <>
                <div className="min-[981px]:row-span-2">
                  <Grades figures={figures} />
                </div>
                <div className="min-[981px]:row-start-2">
                  <Facts figures={figures} />
                </div>
              </>
            ) : null}
            <div className="flex gap-2 min-[981px]:col-start-3 min-[981px]:row-span-2 min-[981px]:row-start-1">
              <Button aria-label={`Analyse ${b.name}`} disabled={busyId !== null} onClick={() => onOpen(b, 'reference')}>
                {busyId === b.id ? 'Opening…' : 'Analyse'}
              </Button>
              <Button variant="ghost" aria-label={`Compare ${b.name}`} disabled={busyId !== null} onClick={() => onOpen(b, 'compare')}>
                Compare
              </Button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
