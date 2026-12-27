'use client'

// The character page below the import box, as tabs (PX4). Overview is in this chunk, so the build card and Next 3 steps paint
// without waiting for anything else; each other tab is its own chunk, fetched when the tab first opens (PX9).
import { useEffect, useMemo } from 'react'
import dynamic from 'next/dynamic'
import type { Analysis, AnalyzeOptions } from '@poe2/core'
import { defenceAxis, healthChecks, nextSteps, provenImmunities, sharePreview, weakestAxis, type DamageAxis, type DefenceAxis } from '@poe2/core'
import { useDamageAxis } from '@/lib/useDamageAxis'
import { ProToggle } from '@/components/shared/ProToggle'
import { BuildScore } from '@/components/BuildScore'
import { useGearReview } from '@/lib/useGearReview'
import { Recommendations } from '@/components/Recommendations'
import { Skeleton } from '@/components/Skeleton'
import { changedFor } from '@/lib/characterNotes'
import type { TabId } from '@/lib/characterTab'
import { usePrefs } from '@/hooks/usePrefs'
import { ChangedSincePanel } from './ChangedSincePanel'
import { FreshnessLine } from './FreshnessLine'
import { EasyWins } from './EasyWins'
import { CharacterTabs, type TabDef } from './CharacterTabs'
import { CopyLink } from './CopyLink'
import { characterShareLink } from '@/lib/pobLink'
import { CouldntCheck } from './CouldntCheck'
import { ShareCard } from './ShareCard'
import { CharacterBanner, GradeCards, VerdictLine } from './Showcase'
import { DamageSplitCard, MaxHitCard, ResistanceCard } from './OverviewFigures'
import { HoldingUp } from './HoldingUp'
import { V2Card } from '@/components/v2'
import { Constellation } from './Constellation'
import '@/styles/overview-v2.css'
import { NextSteps } from './NextSteps'
import { damageLever, damageLeverCost, stepFindings } from './topFixesData'
import type { OutlineInput } from './CharacterSheet'
import { Panel } from './tabs/Panel'
import type { PanelProps } from './tabs/types'
import type { CharacterHistory } from '@/lib/useCharacterHistory'
import type { ModTiersState } from '@/lib/useModTiers'
import type { PassiveTreeState } from '@/lib/usePassiveTree'
import type { SupportCatalogState } from '@/lib/useSupportCatalog'

import { CharacterStatus } from './CharacterStatus'
import { useCharacterSlot } from '@/lib/characterSlot'
const lazyTab = (load: () => Promise<{ default: (p: PanelProps) => React.ReactNode }>) =>
  dynamic(load, { ssr: false, loading: () => <Skeleton /> })
const SheetTab = lazyTab(() => import('./tabs/SheetTab'))
const DefenceTab = lazyTab(() => import('./tabs/DefenceTab'))
const DamageTab = lazyTab(() => import('./tabs/DamageTab'))
const GearTab = lazyTab(() => import('./tabs/GearTab'))
const ProgressTab = lazyTab(() => import('./tabs/ProgressTab'))
const AdvancedTab = lazyTab(() => import('./tabs/AdvancedTab'))

const TABS: TabDef[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'sheet', label: 'Sheet' },
  { id: 'defences', label: 'Defence' },
  { id: 'damage', label: 'Damage' },
  { id: 'gear', label: 'Gear' },
  { id: 'progress', label: 'Progress' },
  { id: 'advanced', label: 'Advanced' },
]
/** A reference build keeps no history, targets or comparisons, so it has no Progress tab. */
const REFERENCE_TABS: TabDef[] = TABS.filter((t) => t.id !== 'progress')

/** Warms the other tabs' chunks once the page is idle, so a tab tap rarely waits on the network. */
function prefetchTabs() {
  void import('./tabs/SheetTab')
  void import('./tabs/DefenceTab')
  void import('./tabs/GearTab')
  void import('./tabs/DamageTab')
  void import('./tabs/ProgressTab')
  void import('./tabs/AdvancedTab')
}

/**
 * The Overview panel (Gilded Atlas v2): the verdict, three grade cards, then Next 3 steps (with all findings in place),
 * so a phone reaches the advice before the charts (C1). From 981px up it is two columns (overview-v2.css). Left:
 * Resistances & Cap, Max Effective Hit Taken, the damage split and the health-check constellation. Right: Next 3 steps,
 * Holding up / Gaps and "Why these grades". Since-last-import and what could not be checked stay.
 */
function OverviewPanel({
  analysis: a,
  history,
  tiersState,
  catalogState,
  defAxis,
  damage,
  damageReady,
  damageFailed,
  expandFindings,
  fixesReady,
}: PanelProps & { defAxis: DefenceAxis; damage: DamageAxis | null; damageReady: boolean; damageFailed: boolean; expandFindings: boolean; fixesReady: boolean }) {
  const returning = changedFor(a, history.snapshots).available
  const { proDetail } = usePrefs()
  const { review, ready, failed: gearFailed } = useGearReview(a, tiersState, catalogState)
  const steps = useMemo(
    () => nextSteps({ defence: defAxis, swaps: ready ? (review?.swaps ?? []) : [], damage, damageLever: damageLever(a.recommendations), damageLeverCost: damageLeverCost(a.recommendations), findings: stepFindings(a.recommendations), unchecked: [...(gearFailed ? ['gear' as const] : []), ...(damageFailed ? ['damage' as const] : [])],
        // C3: step 1 is the verdict's own fix, so the headline and the steps don't name two different firsts.
        lead: weakestAxis({ defence: defAxis, defense: a.defense, gear: ready ? review : null, damage }) }),
    [a, defAxis, review, ready, damage, gearFailed, damageFailed],
  )
  // Gear is graded on load: "grading…" until the affix data and the gem data are in (or either failed, then it is not graded).
  const gearState = ready || gearFailed ? 'ready' : 'loading'
  const stepsReady = fixesReady && gearState === 'ready' && damageReady
  const axes = { defence: defAxis, gear: ready ? review : null, gearState, gearFailed, damage, damageReady, damageFailed } as const
  return (
    <Panel id="overview" title="Overview">
      <div className="v2 ov2">
        <VerdictLine analysis={a} axes={axes} />
        <GradeCards analysis={a} axes={axes} />
        <div className="ov2-cols">
          <div className="ov2-next">
            <NextSteps
              steps={steps}
              report={a.recommendations}
              league={a.identity.league}
              expand={expandFindings}
              pending={!stepsReady}
              all={
                <>
                  {/* Pro detail opens every finding's measured reasoning, cost and evidence by default. */}
                  <div className="mb-2 flex justify-end">
                    <ProToggle />
                  </div>
                  <Recommendations report={a.recommendations} />
                  <div className="mt-3">
                    <EasyWins analysis={a} tiersState={tiersState} proDetail={proDetail} />
                  </div>
                </>
              }
            />
          </div>
          <div className="ov2-since">
            <FreshnessLine analysis={a} />
            {returning ? <ChangedSincePanel analysis={a} snapshots={history.snapshots} /> : null}
          </div>
          <div className="ov2-col" data-col="figures">
            <ResistanceCard analysis={a} />
            <MaxHitCard analysis={a} />
            <DamageSplitCard analysis={a} />
            <V2Card title="Health checks" className="ov2-health">
              <Constellation analysis={a} defence={defAxis} damage={damage} damagePending={!damageReady} damageDataFailed={damageFailed} settled={fixesReady} />
            </V2Card>
          </div>
          <div className="ov2-col" data-col="reading">
            <HoldingUp assessment={a.assessment} />
            <BuildScore assessment={a.assessment} keystones={a.keystones} axis={defAxis} damage={damage} crossValidated={a.pobStats !== null && (a.reconciliation?.major ?? 0) === 0} />
          </div>
        </div>
        <CouldntCheck analysis={a} />
      </div>
    </Panel>
  )
}

export function CharacterResults({
  analysis: a,
  sourceUrl,
  pobCode,
  outlineInput,
  history,
  tiersState,
  treeState,
  catalogState,
  analysisOptions,
  fixesReady,
  tab,
  target,
  onTab,
  importOpen,
  onLoadAnother,
}: {
  analysis: Analysis
  sourceUrl: string | null
  /** The PoB code behind the character, when it came from one: "Copy link" then gives its `#pob=` link. */
  pobCode: string | null
  /** The paste behind the character (code, box, config toggle), for the Sheet tab. Null for a poe.ninja JSON import. */
  outlineInput: OutlineInput | null
  history: CharacterHistory
  tiersState: ModTiersState
  treeState: PassiveTreeState
  catalogState: SupportCatalogState
  analysisOptions: AnalyzeOptions
  /** False until the full analysis has run: the steps are written once, from it, so a skeleton holds their place. */
  fixesReady: boolean
  tab: TabId
  /** The hash id to scroll to once the tab's panel is mounted (an alias or an element inside a panel). */
  target: string | null
  onTab: (id: TabId) => void
  /** Whether the import box ("Load another character") is open, and the banner button that toggles it. */
  importOpen: boolean
  onLoadAnother: () => void
}) {
  const props: PanelProps = { analysis: a, history, tiersState, treeState, catalogState, analysisOptions, pobCode: pobCode ?? outlineInput?.code ?? null }
  const { axis: damage, ready: damageReady, failed: damageFailed } = useDamageAxis(a)
  const defAxis = useMemo(() => defenceAxis(a.assessment, a.defense), [a])
  const health = useMemo(
    () => ({
      checks: healthChecks({ analysis: a, defence: defAxis, damage, damagePending: !damageReady, damageDataFailed: damageFailed, damageLever: damageLever(a.recommendations) }),
      immunities: provenImmunities(a),
    }),
    [a, defAxis, damage, damageReady, damageFailed],
  )
  const code = pobCode ?? outlineInput?.code
  // A reference build is never shared from here (no `#pob=` link carries its code) and has its own load and clear
  // controls above the results.
  const reference = useCharacterSlot() === 'reference'
  const actions = reference ? null : (
    <>
      {code ? <CopyLink url={sourceUrl} code={code} box={outlineInput?.box} config={outlineInput?.config} ninja={outlineInput?.ninja} name={a.identity.name} preview={sharePreview(a)} /> : null}
      <ShareCard analysis={a} health={health} shareLink={(href) => characterShareLink(href, { url: sourceUrl, code, box: outlineInput?.box, config: outlineInput?.config, ninja: outlineInput?.ninja })} diff={history.diff} />
      <button type="button" className="btn btn-secondary btn-sm" aria-expanded={importOpen} aria-controls="import-box" onClick={onLoadAnother}>
        Load another<span className="sr-only"> character</span>
      </button>
    </>
  )

  useEffect(() => {
    const ric = typeof window.requestIdleCallback === 'function'
    const h = ric ? window.requestIdleCallback(prefetchTabs, { timeout: 4000 }) : window.setTimeout(prefetchTabs, 2000)
    return () => (ric ? window.cancelIdleCallback(h) : window.clearTimeout(h))
  }, [])

  // A link to something inside a panel (`#headroom`): the panel mounts after the hash changes, so wait for
  // the element, open any <details> around it, and scroll to it.
  useEffect(() => {
    if (!target || target === 'findings') return
    let tries = 0
    let raf = 0
    const look = () => {
      const el = document.getElementById(target)
      if (el) {
        for (let n: Element | null = el; n; n = n.parentElement) if (n instanceof HTMLDetailsElement) n.open = true
        el.scrollIntoView({ block: 'start' })
        return
      }
      if (++tries < 120) raf = requestAnimationFrame(look)
    }
    raf = requestAnimationFrame(look)
    return () => cancelAnimationFrame(raf)
  }, [tab, target])

  return (
    <CharacterTabs
      tabs={reference ? REFERENCE_TABS : TABS}
      active={tab}
      onSelect={onTab}
      frame={(tablist) => (
        <>
          <CharacterBanner analysis={a} actions={actions} tabs={tablist} />
          <CharacterStatus analysis={a} />
        </>
      )}
    >
      {tab === 'overview' ? <OverviewPanel {...props} defAxis={defAxis} damage={damage} damageReady={damageReady} damageFailed={damageFailed} expandFindings={target === 'findings'} fixesReady={fixesReady} /> : null}
      {tab === 'sheet' ? <SheetTab {...props} outlineInput={outlineInput} /> : null}
      {tab === 'defences' ? <DefenceTab {...props} /> : null}
      {tab === 'damage' ? <DamageTab {...props} outlineInput={outlineInput} /> : null}
      {tab === 'gear' ? <GearTab {...props} /> : null}
      {tab === 'progress' && !reference ? <ProgressTab {...props} /> : null}
      {tab === 'advanced' ? <AdvancedTab {...props} /> : null}
    </CharacterTabs>
  )
}
