'use client'

/** The Compare tab: your character against one pick, a build or a saved character. Reads both; writes to neither. */

import { useMemo } from 'react'
import { closestFirst, historyFor, snapshotKey, toSnapshot, type Analysis, type CharacterSnapshot } from '@poe2/core'
import { usePersistedState } from '@/hooks/usePersistedState'
import { Button, Select } from '@/components/shared/controls'
import { Skeleton } from '@/components/Skeleton'
import { BASE_PATH } from '@/lib/basePath'
import { BUDGET_LABEL, buildClass, catalogId, type AnalyzableBuild } from '@/lib/catalogBuilds'
import { characterName } from '@/lib/characterName'
import { CURRENT_PATCH } from '@/lib/constants'
import { useLocalStore } from '@/lib/localStore'
import { recentCharacters, recentPath, type RecentCharacter } from '@/lib/recentCharacters'
import { referenceName } from '@/lib/referenceBuild'
import type { ReferenceState } from '@/lib/useReference'
import { CompareBoth } from './CompareBoth'
import { CompareCharacters } from './CompareCharacters'
import type { ReferenceResult } from './ReferenceSlot'

/** `''` is nothing picked; otherwise `build:<catalog id>`, `pasted` or `saved:<key>`. */
type Pick = string

const label = (parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ')
const latest = (all: CharacterSnapshot[], key: string) => historyFor(all, key).at(-1) ?? null

/** Opens a saved character as your own, back on this tab. A full load on purpose: the page reads its query once. */
function reopen(r: RecentCharacter) {
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`${BASE_PATH}${recentPath(r)}#slot=compare`)
}

export function ComparePanel({
  personal,
  state,
  result,
  builds,
  savedKey,
  onSaved,
  onOpenBuild,
  onLoad,
  onExample,
  exampleBusy,
  exampleError,
}: {
  personal: Analysis | null
  state: ReferenceState
  result: ReferenceResult
  builds: readonly AnalyzableBuild[]
  /** The saved character picked, or null when the pick is the open build. */
  savedKey: string | null
  onSaved: (key: string | null) => void
  onOpenBuild: (build: AnalyzableBuild, then: 'compare') => void
  onLoad: () => void
  onExample: () => void
  exampleBusy: boolean
  exampleError: boolean
}) {
  const { state: saved } = usePersistedState()
  const recents = useLocalStore(recentCharacters)
  const { reference, pasted } = state
  const snapshots = saved.character.snapshots
  const mineKey = personal ? snapshotKey(personal.identity) : null
  const others = useMemo(
    () =>
      closestFirst(
        personal ? { className: personal.identity.className ?? null, level: personal.identity.level ?? null } : null,
        recents.filter((r) => r.key !== mineKey && latest(snapshots, r.key)),
      ),
    [personal, recents, mineKey, snapshots],
  )
  const mine = useMemo(() => (personal ? toSnapshot(personal, '', personal.keystones, CURRENT_PATCH) : null), [personal])

  if (!personal || !mine) {
    // Without its code, reopening would ask poe.ninja, which refuses.
    const openable = recents.filter((r) => r.code || r.ninjaCode)
    return (
      <section data-testid="compare-panel" className="card" data-surface="data" aria-labelledby="compare-title">
        <h1 id="compare-title" className="title-sentence text-lg">
          Compare
        </h1>
        <p className="mt-1 text-sm text-ink-dim">Load your character first, then pick a build or a saved character to compare it with.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="primary" onClick={onLoad}>
            Load your character
          </Button>
          <Button onClick={onExample} disabled={exampleBusy}>
            {exampleBusy ? 'Loading the example…' : 'Try an example character'}
          </Button>
        </div>
        {exampleError ? (
          <p role="alert" className="mt-2 text-sm text-danger">
            Could not load the example character.
          </p>
        ) : null}
        {openable.length ? (
          <>
            <h2 className="mt-4 text-sm font-medium text-ink">Or use a saved character as yours</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {openable.map((r) => (
                <Button key={r.key} onClick={() => reopen(r)}>
                  {label([r.name, r.level === null ? null : `Lv ${r.level}`])}
                </Button>
              ))}
            </div>
          </>
        ) : null}
      </section>
    )
  }

  const other = savedKey ? (others.find((r) => r.key === savedKey) ?? null) : null
  // A saved pick that has since been loaded as your own character is no longer one of the others: fall back to the open build.
  const pick: Pick = other ? `saved:${other.key}` : !reference ? '' : reference.source === 'manual' ? 'pasted' : `build:${reference.id}`
  const theirs = other ? latest(snapshots, other.key) : null
  const choose = (value: Pick) => {
    if (value.startsWith('saved:')) return onSaved(value.slice(6))
    if (value === 'pasted') {
      state.claim()
      if (pasted) state.open(pasted)
      return onSaved(null)
    }
    const build = builds.find((b) => value === `build:${catalogId(b)}`)
    if (build) onOpenBuild(build, 'compare')
  }

  // The group holding the closest match leads; each group is closest first already.
  const target = { className: personal.identity.className ?? null, level: personal.identity.level ?? null }
  const first = closestFirst(target, [
    ...builds.slice(0, 1).map((b) => ({ saved: false, className: b.ascendancy ?? b.className, level: b.level as number | null })),
    ...others.slice(0, 1).map((r) => ({ saved: true, className: r.className, level: r.level })),
  ])[0]
  const buildGroup = (
    <optgroup key="builds" label="Builds">
      {builds.map((b) => (
        <option key={b.id} value={`build:${catalogId(b)}`}>
          {label([b.name, buildClass(b), `Lv ${b.level}`, b.budget ? BUDGET_LABEL[b.budget] : null])}
        </option>
      ))}
      {pasted ? <option value="pasted">{referenceName(pasted)}</option> : null}
    </optgroup>
  )
  const savedGroup = others.length ? (
    <optgroup key="saved" label="Saved characters">
      {others.map((r) => (
        <option key={r.key} value={`saved:${r.key}`}>
          {label([r.name, r.className, r.level === null ? null : `Lv ${r.level}`])}
        </option>
      ))}
    </optgroup>
  ) : null

  return (
    <section data-testid="compare-panel" aria-labelledby="compare-title">
      <div className="card" data-surface="data">
        <h1 id="compare-title" className="title-sentence text-lg">
          Compare
        </h1>
        <label className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink-dim">
          <span>
            <strong className="font-medium text-ink">{characterName(personal)}</strong> vs
          </span>
          <Select value={pick} onChange={(e) => choose(e.target.value)} disabled={state.busyId !== null} aria-label="Compare with" className="w-full min-w-0 sm:w-auto sm:max-w-full">
            <option value="" disabled>
              Pick a build or a saved character
            </option>
            {first?.saved ? [savedGroup, buildGroup] : [buildGroup, savedGroup]}
          </Select>
        </label>
        <p className="mt-2 text-sm text-ink-dim">The builds are goals, not targets for today: four of the five are level 90 or higher.</p>
        {state.error ? (
          <p role="alert" className="mt-2 text-sm text-danger">
            {state.error}
          </p>
        ) : null}
      </div>

      <div className="mt-2">
        {state.busyId ? (
          <Skeleton />
        ) : other && theirs ? (
          <CompareCharacters mine={mine} theirs={theirs} mineName={characterName(personal)} theirName={other.name} />
        ) : !reference ? null : result.error ? (
          <p role="alert" data-surface="data" className="card text-sm text-danger">
            {result.error}
          </p>
        ) : result.analysis ? (
          <CompareBoth personal={personal} reference={result.analysis} mine={characterName(personal)} theirs={referenceName(reference, result.analysis.identity.name)} />
        ) : (
          <Skeleton />
        )}
      </div>
    </section>
  )
}
