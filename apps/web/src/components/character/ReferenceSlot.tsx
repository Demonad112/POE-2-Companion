'use client'

/**
 * The reference slot (B5): a build pasted (or handed over) to inspect beside your own character. It has its own
 * decode and analysis state and its own run counter, so a slow result for an older paste can never land on a newer
 * one or on the personal slot. It reuses the personal results UI under `CharacterSlotContext` = 'reference', which
 * turns off every save into the personal character's data. Nothing here puts the code into a URL or a log.
 */

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { analyzeCharacter, pobToCharModel, type Analysis } from '@poe2/core'
import { Button, Textarea } from '@/components/shared/controls'
import { Detail } from '@/components/shared/Detail'
import { Skeleton } from '@/components/Skeleton'
import { CharacterSlotContext } from '@/lib/characterSlot'
import { TAB_IDS, type TabId } from '@/lib/characterTab'
import { characterName } from '@/lib/characterName'
import { requestImportFocus } from '@/lib/focus'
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
  clearReference,
  manualReference,
  readReference,
  writeReference,
  type CharacterMode,
  type ReferenceBuild,
  type ReferenceError,
} from '@/lib/referenceBuild'

const CharacterResults = dynamic(() => import('@/components/character/CharacterResults').then((m) => m.CharacterResults), {
  ssr: false,
  loading: () => <Skeleton />,
})

/** A reference build keeps no history: the Progress tab is hidden and the since-last panel never shows. */
const NO_HISTORY: CharacterHistory = { snapshots: [], diff: null }
const noop = () => {}

const ABOUT: DetailText = {
  basic: 'A reference build is only for looking. It never changes your own character, and it is forgotten when you close this tab.',
  pro: 'The reference is kept in this tab’s session storage under its own key. Your character, its history, notes, item plans and targets stay in local storage and are never read or written by the reference. The code is never put in the address bar or a share link.',
}
const COMPARE_NOTE: DetailText = {
  basic: 'Compare Both opens once your character and a reference build have both been analysed.',
  pro: 'Compare Both needs a finished analysis in each slot: import your own character under My Character and load a reference here. Nothing is recalculated to make them match; each side keeps its own gear, level, skill and settings.',
}

export function SlotSwitcher({ mode, onChange, canCompare = false }: { mode: CharacterMode; onChange: (m: CharacterMode) => void; canCompare?: boolean }) {
  const noteId = useId()
  const item = (value: CharacterMode, label: string, disabled = false) => (
    <button
      type="button"
      className="seg-item min-w-0 px-2 text-center leading-tight whitespace-normal"
      aria-pressed={mode === value}
      disabled={disabled}
      aria-describedby={disabled ? noteId : undefined}
      onClick={() => onChange(value)}
    >
      {label}
    </button>
  )
  return (
    <div className="mb-3" data-testid="slot-switcher">
      {/* Three equal cells that wrap their labels, so the row fits a 280px phone without scrolling sideways. */}
      <div role="group" aria-label="Character slot" className="seg grid w-full grid-cols-3 sm:inline-grid sm:w-auto">
        {item('personal', 'My Character')}
        {item('reference', 'Reference Build')}
        {item('compare', 'Compare Both', !canCompare && mode !== 'compare')}
      </div>
      {canCompare ? null : mode === 'reference' ? (
        <p id={noteId} className="mt-1 text-[length:var(--fs-12)] text-ink-mute">
          <Detail text={COMPARE_NOTE} />
        </p>
      ) : (
        <span id={noteId} className="sr-only">
          Compare Both opens once both slots have an analysis.
        </span>
      )}
    </div>
  )
}

function sourceLine(ref: ReferenceBuild, a: Analysis | null): string {
  const level = a?.identity.level
  return [
    ref.creator ? `by ${ref.creator}` : ref.source === 'manual' ? 'Pasted code' : null,
    ref.patch ? `Patch ${ref.patch}` : null,
    level != null ? `Level ${level}` : null,
  ]
    .filter(Boolean)
    .join(' · ')
}

export function ReferenceSlot({ onLeave, onAnalysis }: { onLeave: () => void; onAnalysis?: (a: Analysis | null) => void }) {
  const [reference, setReference] = useState<ReferenceBuild | null>(null)
  const [readError, setReadError] = useState<ReferenceError | null>(null)
  const [pasteError, setPasteError] = useState<string | null>(null)
  const [paste, setPaste] = useState('')
  const [confirmReplace, setConfirmReplace] = useState(false)
  const [checking, setChecking] = useState(false)
  const [raw, setRaw] = useState<unknown>(null)
  const [analysis, setAnalysis] = useState<Analysis | null>(null)
  const [decodeError, setDecodeError] = useState<string | null>(null)
  const [tab, setTab] = useState<TabId>('overview')
  const [opened, setOpened] = useState<ReadonlySet<TabId>>(() => new Set<TabId>(['overview']))
  // One generation per reference: a decode or analysis that finishes after the reference changed is dropped.
  const generation = useRef(0)
  const pasteRun = useRef(0)
  // Read-only hand-off to Compare Both (B6).
  useEffect(() => onAnalysis?.(analysis), [onAnalysis, analysis])

  // Read once on mount (refresh, back/forward, or arriving with `#slot=reference`).
  useEffect(() => {
    const r = readReference()
    /* eslint-disable react-hooks/set-state-in-effect -- reads session storage once, on mount */
    if (r.ok) setReference(r.reference)
    else setReadError(r.error)
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])

  // Decode the reference's code into the model the analysis reads.
  const code = reference?.pobCode ?? null
  useEffect(() => {
    const gen = ++generation.current
    /* eslint-disable react-hooks/set-state-in-effect -- a new reference starts from a clean slate */
    setRaw(null)
    setAnalysis(null)
    setDecodeError(null)
    /* eslint-enable react-hooks/set-state-in-effect */
    if (!code) return
    void pobToCharModel(code).then(
      (model) => {
        if (gen === generation.current) setRaw(model)
      },
      (err: Error) => {
        if (gen === generation.current) setDecodeError(`Could not read that build: ${err.message}`)
      },
    )
  }, [code])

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
    if (!raw) return
    void analyzeCharacter(raw, analysisOptions).then(
      (next) => {
        if (gen === generation.current) setAnalysis(next)
      },
      (err: Error) => {
        if (gen === generation.current) setDecodeError(`Could not analyse that build: ${err.message}`)
      },
    )
  }, [raw, analysisOptions])

  const onTab = useCallback((id: TabId) => {
    if (!(TAB_IDS as readonly string[]).includes(id)) return
    setTab(id)
    setOpened((prev) => (prev.has(id) ? prev : new Set([...prev, id])))
  }, [])

  const submit = useCallback(
    async (replace: boolean) => {
      setPasteError(null)
      const shape = checkCodeShape(paste)
      if (shape) return setPasteError(REFERENCE_ERROR_TEXT[shape])
      if (reference && !replace) return setConfirmReplace(true)
      setConfirmReplace(false)
      // Read before the button disables: the results take focus if the paste came from this form.
      const fromForm = document.getElementById('reference-paste')?.closest('form')?.contains(document.activeElement)
      const run = ++pasteRun.current
      setChecking(true)
      // Checked in full before anything is stored, so a bad paste keeps the current reference.
      const sized = await checkDecodedSize(paste)
      let error: string | null = sized ? REFERENCE_ERROR_TEXT[sized] : null
      if (!error) {
        try {
          await pobToCharModel(paste.trim())
        } catch (err) {
          error = `Could not read that build: ${(err as Error).message}`
        }
      }
      if (run !== pasteRun.current) return
      setChecking(false)
      if (error) return setPasteError(error)
      const written = writeReference(manualReference(paste))
      if (!written.ok) return setPasteError(REFERENCE_ERROR_TEXT[written.error])
      setReadError(null)
      setPaste('')
      setTab('overview')
      if (fromForm) requestImportFocus()
      setReference(written.reference)
    },
    [paste, reference],
  )

  const clear = useCallback(() => {
    pasteRun.current++
    const r = clearReference()
    if (!r.ok) return setPasteError(REFERENCE_ERROR_TEXT[r.error])
    setReference(null)
    setReadError(null)
    setConfirmReplace(false)
    onLeave()
  }, [onLeave])

  const title = analysis ? characterName(analysis) || reference?.title : reference?.title

  const form = (
    <form
      className="mt-3"
      onSubmit={(e) => {
        e.preventDefault()
        void submit(false)
      }}
    >
      <label htmlFor="reference-paste" className="block text-sm text-ink-dim">
        Paste a PoB2 code to inspect as reference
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
          <span>Replace the current reference build? Your own character is not affected either way.</span>
          <Button size="sm" variant="primary" onClick={() => void submit(true)}>
            Replace reference
          </Button>
          <Button size="sm" onClick={() => setConfirmReplace(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className="mt-2">
          <Button type="submit" size="sm" variant="primary" disabled={checking || !paste.trim()}>
            {checking ? 'Checking…' : 'Inspect as reference'}
          </Button>
        </div>
      )}
    </form>
  )

  return (
    <CharacterSlotContext.Provider value="reference">
      <section aria-labelledby="reference-title" data-testid="reference-slot">
        <div className="card" data-surface="data">
          <h1 id="reference-title" className="title-sentence text-lg">
            {reference ? `Reference: ${title}` : 'No reference build loaded'}
          </h1>
          {reference ? (
            <p className="mt-1 text-sm text-ink-dim" data-testid="reference-source">
              {sourceLine(reference, analysis)}
              {reference.guideUrl ? (
                <>
                  {' · '}
                  <a href={reference.guideUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" className="link">
                    Open the guide
                  </a>
                </>
              ) : null}
            </p>
          ) : (
            <p className="mt-1 text-sm text-ink-dim">
              Paste a build code below, or pick one on <Link href="/builds/" className="link">Builds</Link>.
            </p>
          )}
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
              <Button size="sm" onClick={clear}>
                Clear reference
              </Button>
            </div>
          ) : null}
          {reference ? (
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-ink-dim">Load a different reference</summary>
              {form}
            </details>
          ) : (
            form
          )}
        </div>

        <div className="mt-2">
          {decodeError ? (
            <p role="alert" data-surface="data" className="card text-sm text-danger">
              {decodeError}
            </p>
          ) : reference && !analysis ? (
            <Skeleton />
          ) : analysis ? (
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
                tab={tab}
                target={null}
                onTab={onTab}
                importOpen={false}
                onLoadAnother={noop}
              />
            </PobEngineCode>
          ) : null}
        </div>
      </section>
    </CharacterSlotContext.Provider>
  )
}
