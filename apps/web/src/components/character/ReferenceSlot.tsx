'use client'

/**
 * The Builds tab (the reference slot, B5): a ready-made or pasted build, analysed beside your own character. It has its
 * own decode and analysis state and its own run counter, so a slow result for an older build can never land on a newer
 * one or on the personal slot. It reuses the personal results UI under `CharacterSlotContext` = 'reference', which
 * turns off every save into the personal character's data. Nothing here puts the code into a URL or a log.
 */

import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { analyzeCharacter, pobToCharModel, type Analysis } from '@poe2/core'
import { Button, Textarea } from '@/components/shared/controls'
import { Detail } from '@/components/shared/Detail'
import { Skeleton } from '@/components/Skeleton'
import { CharacterSlotContext } from '@/lib/characterSlot'
import { tabForHash, targetForHash, withHash, type TabId } from '@/lib/characterTab'
import { requestImportFocus } from '@/lib/focus'
import { COPY_FULL_CODE, CUT_OFF_CODE, isDecodeError } from '@/lib/pasteText'
import { SHIPPED_DATA_VERSION } from '@/lib/constants'
import { analysisNeedsDisplay, useModTiers } from '@/lib/useModTiers'
import { usePassiveTree } from '@/lib/usePassiveTree'
import { useSupportCatalog } from '@/lib/useSupportCatalog'
import { useBaseCatalog } from '@/lib/useBaseCatalog'
import { useGemLevelRequirements } from '@/lib/useGemLevelRequirements'
import { PobEngineCode, unsupportedTree, usePobEngine } from '@/lib/usePobEngine'
import type { CharacterHistory } from '@/lib/useCharacterHistory'
import type { DetailText } from '@/lib/detailMode'
import {
  REFERENCE_ERROR_TEXT,
  checkCodeShape,
  checkDecodedSize,
  manualReference,
  referenceName,
  type CharacterMode,
  type ReferenceBuild,
} from '@/lib/referenceBuild'
import type { AnalyzableBuild } from '@/lib/catalogBuilds'
import type { ReferenceState } from '@/lib/useReference'
import { BuildList } from './BuildList'

const CharacterResults = lazy(() => import('@/components/character/CharacterResults').then((m) => ({ default: m.CharacterResults })))

/** A reference build keeps no history: the Progress tab is hidden and the since-last panel never shows. */
const NO_HISTORY: CharacterHistory = { snapshots: [], diff: null }
const noop = () => {}

const ABOUT: DetailText = {
  basic: 'Builds here are only for looking. They never change your own character, and they are forgotten when you close this tab.',
  pro: 'The open build is kept in this tab’s session storage under its own key. Your character, its history, notes, item plans and targets stay in local storage and are never read or written by it. The code is never put in the address bar or a share link.',
}

const SLOTS: readonly [CharacterMode, string][] = [
  ['personal', 'My Character'],
  ['reference', 'Builds'],
  ['compare', 'Compare'],
]

export function SlotSwitcher({ mode, onChange }: { mode: CharacterMode; onChange: (m: CharacterMode) => void }) {
  return (
    <div className="mb-3" data-testid="slot-switcher">
      {/* Three equal cells that wrap their labels, so the row fits a 280px phone without scrolling sideways. */}
      <div role="group" aria-label="Character slot" className="seg grid w-full grid-cols-3 sm:inline-grid sm:w-auto">
        {SLOTS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className="seg-item min-w-0 px-2 text-center leading-tight whitespace-normal"
            aria-pressed={mode === value}
            onClick={() => onChange(value)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Why a build's code could not be read, without the decoder's own error. */
const readFailure = (err: Error): string => (isDecodeError(err) ? CUT_OFF_CODE : `Could not read that build. ${COPY_FULL_CODE}`)

/** What the Compare tab reads from this slot. */
export interface ReferenceResult {
  analysis: Analysis | null
  error: string | null
}

function sourceLine(ref: ReferenceBuild): string {
  return [
    ref.creator ? `by ${ref.creator}` : null,
    ref.source === 'manual' ? 'Pasted PoB code' : 'PoB code',
    ref.patch ? `Patch ${ref.patch}` : null,
  ]
    .filter(Boolean)
    .join(' · ')
}

export function ReferenceSlot({
  state,
  builds,
  onOpenBuild,
  onResult,
}: {
  state: ReferenceState
  /** The listed builds, in the order to show them. */
  builds: readonly AnalyzableBuild[]
  onOpenBuild: (build: AnalyzableBuild, then: 'reference' | 'compare') => void
  onResult: (r: ReferenceResult) => void
}) {
  const { reference, readError, claim, open } = state
  const [pasteError, setPasteError] = useState<string | null>(null)
  const [paste, setPaste] = useState('')
  const [confirmReplace, setConfirmReplace] = useState(false)
  const [checking, setChecking] = useState(false)
  // Each keeps the build it was made from, so a figure can never show under another build's name.
  const [decoded, setDecoded] = useState<{ of: ReferenceBuild; model: unknown } | null>(null)
  const [result, setResult] = useState<{ of: ReferenceBuild; analysis: Analysis } | null>(null)
  const [failure, setFailure] = useState<{ of: ReferenceBuild; text: string } | null>(null)
  /** "Change build" opens the list over the open build. */
  const [choosing, setChoosing] = useState(false)
  // The open tab as a hash, like the personal slot's, but never written to the address bar.
  const [{ hash, opened }, setTabState] = useState(() => ({ hash: '', opened: new Set<TabId>(['overview']) as ReadonlySet<TabId> }))
  const openHash = useCallback((next: string) => setTabState((prev) => withHash(prev, next)), [])
  // One generation per build: a decode or analysis that finishes after the build changed is dropped.
  const generation = useRef(0)

  const raw = decoded && decoded.of === reference ? decoded.model : null
  const analysis = result && result.of === reference ? result.analysis : null
  const decodeError = failure && failure.of === reference ? failure.text : null
  // Read-only hand-off to Compare (B6).
  useEffect(() => onResult({ analysis, error: decodeError }), [onResult, analysis, decodeError])

  // Decode the build's code into the model the analysis reads, under the name the build is listed by.
  const code = reference?.pobCode ?? null
  useEffect(() => {
    const gen = ++generation.current
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new build opens on its overview
    openHash('')
    setChoosing(false)
    if (!reference) return
    void pobToCharModel(reference.pobCode).then(
      (model) => {
        if (gen === generation.current) setDecoded({ of: reference, model: { ...model, name: referenceName(reference, model.name) } })
      },
      (err: Error) => {
        if (gen === generation.current) setFailure({ of: reference, text: readFailure(err) })
      },
    )
  }, [reference, openHash])

  // As on the personal slot: the mod display text loads when a tab that shows it opens, or the analysis asks for it.
  const [tiersBase, setTiersBase] = useState(false)
  const displayTab = opened.has('gear') || opened.has('damage') || opened.has('advanced')
  const tiersState = useModTiers(raw !== null, tiersBase && displayTab, analysis?.identity.className === 'Martial Artist')
  const wantsDisplay = useMemo(() => analysisNeedsDisplay(analysis, tiersState), [analysis, tiersState])
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-way latch for the hook
    if (wantsDisplay) setTiersBase(true)
  }, [wantsDisplay])
  const treeState = usePassiveTree(raw !== null)
  const tiersSettled = tiersState.status === 'ready' || tiersState.status === 'error'
  const catalogState = useSupportCatalog(raw !== null && tiersSettled)
  const bases = useBaseCatalog(raw !== null && tiersSettled)
  const gemLevelRequirements = useGemLevelRequirements(raw !== null && tiersSettled)
  // The engine is the same lazy module the personal slot uses; its answers are keyed by code, so slots cannot mix.
  const engine = usePobEngine(raw !== null ? code : null, unsupportedTree(raw))
  const baseTiers = tiersState.status === 'ready' ? tiersState.base : null
  const tree = treeState.status === 'ready' ? treeState.tree : null
  const catalog = catalogState.status === 'ready' ? catalogState.catalog : null
  const analysisOptions = useMemo(
    () => ({
      ...(baseTiers ? { tiers: baseTiers } : {}),
      ...(tree ? { tree } : {}),
      ...(catalog ? { catalog } : {}),
      ...(bases ? { bases } : {}),
      ...(gemLevelRequirements ? { gemLevelRequirements } : {}),
      ladder: null,
      source: 'pob-export' as const,
      engine,
      dataVersion: SHIPPED_DATA_VERSION,
    }),
    [baseTiers, tree, catalog, bases, gemLevelRequirements, engine],
  )
  useEffect(() => {
    const gen = generation.current
    if (!raw || !reference) return
    void analyzeCharacter(raw, analysisOptions).then(
      (next) => {
        if (gen === generation.current) setResult({ of: reference, analysis: next })
      },
      (err: Error) => {
        if (gen === generation.current) setFailure({ of: reference, text: `Could not analyse that build: ${err.message}` })
      },
    )
  }, [raw, reference, analysisOptions])

  const onTab = useCallback((id: TabId) => openHash(`#${id}`), [openHash])

  const submit = useCallback(
    async (replace: boolean) => {
      setPasteError(null)
      const shape = checkCodeShape(paste)
      if (shape) return setPasteError(REFERENCE_ERROR_TEXT[shape])
      if (reference && !replace) return setConfirmReplace(true)
      setConfirmReplace(false)
      // Read before the button disables: the results take focus if the paste came from this form.
      const fromForm = document.getElementById('reference-paste')?.closest('form')?.contains(document.activeElement)
      const wanted = claim()
      setChecking(true)
      // Checked in full before anything is stored, so a bad paste keeps the current reference.
      const sized = await checkDecodedSize(paste)
      let error: string | null = sized ? REFERENCE_ERROR_TEXT[sized] : null
      if (!error) {
        try {
          await pobToCharModel(paste.trim())
        } catch (err) {
          error = readFailure(err as Error)
        }
      }
      setChecking(false)
      if (!wanted()) return
      error ??= open(manualReference(paste))
      if (error) return setPasteError(error)
      setPaste('')
      if (fromForm) requestImportFocus()
    },
    [paste, reference, claim, open],
  )

  const title = reference ? referenceName(reference, analysis?.identity.name) : null

  const form = (
    <form
      className="mt-3"
      onSubmit={(e) => {
        e.preventDefault()
        void submit(false)
      }}
    >
      <label htmlFor="reference-paste" className="block text-sm text-ink-dim">
        Or paste your own build code
      </label>
      <Textarea
        id="reference-paste"
        rows={3}
        value={paste}
        onChange={(e) => {
          setPaste(e.target.value)
          setConfirmReplace(false)
        }}
        spellCheck={false}
        autoComplete="off"
        className="mt-1 w-full font-mono text-[length:var(--fs-12)]"
        aria-describedby={pasteError ? 'reference-paste-error' : undefined}
      />
      {pasteError ? (
        <p id="reference-paste-error" role="alert" className="mt-1 text-sm text-danger">
          {pasteError}
        </p>
      ) : null}
      {confirmReplace ? (
        <div role="alert" className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span>Replace the build that is open? Your own character is not affected either way.</span>
          <Button size="sm" variant="primary" onClick={() => void submit(true)}>
            Replace build
          </Button>
          <Button size="sm" onClick={() => setConfirmReplace(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className="mt-2">
          <Button type="submit" size="sm" variant="primary" disabled={checking || !paste.trim()}>
            {checking ? 'Checking…' : 'Analyse this code'}
          </Button>
        </div>
      )}
    </form>
  )

  const choices = (
    <>
      <p className="mt-2 text-sm text-ink-dim">These are goals, not targets for today: four of the five are level 90 or higher.</p>
      <BuildList builds={builds} busyId={state.busyId} onOpen={onOpenBuild} />
      {state.error ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      {form}
    </>
  )

  const changeBuild = (
    <Button
      size="sm"
      aria-expanded={choosing}
      aria-controls="reference-choices"
      onClick={() => {
        setChoosing(!choosing)
        if (!choosing) requestAnimationFrame(() => document.getElementById('reference-choices')?.scrollIntoView({ block: 'nearest' }))
      }}
    >
      Change build
    </Button>
  )
  const about = reference ? (
    <span data-testid="reference-source">
      {sourceLine(reference)}
      {reference.guideUrl ? (
        <>
          {' · '}
          <a href={reference.guideUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" className="link">
            Open the guide
          </a>
        </>
      ) : null}
    </span>
  ) : null

  // One header (CHAR-7): the results' banner names the build. Until it is on the page this card does, also while the
  // results' code downloads (#247).
  const loading = reference ? (
    <>
      <div className="card flex flex-wrap items-center justify-between gap-3" data-surface="data">
        <div className="min-w-0">
          <h1 className="title-sentence text-lg">{title}</h1>
          <p className="mt-1 text-sm text-ink-dim">{about}</p>
        </div>
        {changeBuild}
      </div>
      <div className="mt-2">
        {decodeError ? (
          <p role="alert" data-surface="data" className="card text-sm text-danger">
            {decodeError}
          </p>
        ) : (
          <Skeleton />
        )}
      </div>
    </>
  ) : null

  return (
    <CharacterSlotContext.Provider value="reference">
      <section aria-label="Builds" data-testid="reference-slot">
        <div id="reference-choices" className="card mb-2" data-surface="data" hidden={reference !== null && !choosing && !readError}>
          {reference ? <h2 className="title-sentence text-lg">Change build</h2> : <h1 className="title-sentence text-lg">Builds</h1>}
          <p className="mt-2 text-[length:var(--fs-12)] leading-relaxed text-ink-mute">
            <Detail text={ABOUT} />
          </p>
          {readError ? (
            <p role="alert" className="mt-2 text-sm text-danger">
              {REFERENCE_ERROR_TEXT[readError]}
            </p>
          ) : null}
          {reference || readError === 'invalid-schema' || readError === 'unsupported-format' || readError === 'too-large' ? (
            <div className="mt-3">
              <Button size="sm" onClick={state.close}>
                Close build
              </Button>
            </div>
          ) : null}
          {choices}
        </div>

        {analysis && !decodeError ? (
          <Suspense fallback={loading}>
            <div className="mt-2">
              <PobEngineCode value={code}>
                <CharacterResults
                  analysis={analysis}
                  sourceUrl={null}
                  pobCode={code}
                  outlineInput={code ? { code, box: 'pob', config: 'own', name: null } : null}
                  history={NO_HISTORY}
                  tiersState={tiersState}
                  treeState={treeState}
                  catalogState={catalogState}
                  analysisOptions={analysisOptions}
                  fixesReady={tiersSettled}
                  tab={tabForHash(hash)}
                  target={targetForHash(hash)}
                  onTab={onTab}
                  onLink={openHash}
                  importOpen={false}
                  onLoadAnother={noop}
                  referenceHeader={{ about, actions: changeBuild }}
                />
              </PobEngineCode>
            </div>
          </Suspense>
        ) : reference ? (
          loading
        ) : null}
      </section>
    </CharacterSlotContext.Provider>
  )
}
