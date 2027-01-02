'use client'

/**
 * Item builder sheet: plan one armour or jewellery piece line by line. All of the choosing, ordering and checking is
 * in `@poe2/core` (`gear/builder.ts`); this only renders it and keeps the player's picks.
 *
 * Opens on the equipped item. "Next step" changes one or two lines, "Best" fills every line. Defence/offence share and
 * "fill missing resistances" steer the ordering of each line's top 3. Damage needs a PoB code and is calculated on
 * request (the engine takes 10 to 25 seconds, so it is never run on every change).
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import {
  analyzeItem,
  builderBlock,
  builderSlot,
  builderTradeLink,
  DEFENCE_STEPS,
  engineDamageChange,
  evaluate,
  initialState,
  normalizeState,
  planLines,
  replaceSlotItem,
  treeMismatchText,
  type Analysis,
  type BuilderContext,
  type BuilderMode,
  type BuilderState,
  type DefenceShare,
  type PobEngineResult,
} from '@poe2/core'
import { Button, Range, Segmented, Select } from '@/components/shared/controls'
import { TRADE_LEAGUE } from '@/lib/constants'
import { calcEditedCode } from '@/lib/calcEditedCode'
import { itemBuilderStore, planSignature, readPlan, savePlan } from '@/lib/itemBuilderStore'
import { useCharacterSlot } from '@/lib/characterSlot'
import type { ModTiersState } from '@/lib/useModTiers'
import { useBaseCatalog } from '@/lib/useBaseCatalog'
import { usePobEngineStatus } from '@/lib/usePobEngine'
import { StartEngineButton } from './tabs/EngineStatus'
import { useTradeMap } from './TopFixes'

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
const NONE = '__none__'

const pct = (n: number) => `${Math.round(n)}%`
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Plain reason the builder is off for a character the shipped data does not cover, or null when it covers it. */
export function staleReason(a: Pick<Analysis, 'treeCheck' | 'newerLine'>): string | null {
  if (a.newerLine) {
    return `This character is on the ${a.newerLine.character} line and the item data here is ${a.newerLine.data}. Affixes and their tiers can change between lines, so planned items would be wrong. The builder is off until the data is updated.`
  }
  // C4: core words the tree mismatch, so an older (0.5) tree is never called newer than the data.
  if (a.treeCheck.status === 'stale') return `${treeMismatchText(a.treeCheck)} The item builder needs matching game data because affixes and their tiers can change between patches.`
  return null
}

export function ItemBuilder({
  analysis,
  slotId,
  tiersState,
  pobCode,
  league,
  onClose,
}: {
  analysis: Analysis
  slotId: number
  tiersState: ModTiersState
  pobCode: string | null
  league?: string | null
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const slot = builderSlot(slotId)
  const catalog = useBaseCatalog(true)
  const stale = staleReason(analysis)

  const raw = analysis.items.find((i) => i.slotId === slotId && i.active) ?? null
  const ctx: BuilderContext | null = useMemo(() => {
    if (tiersState.status !== 'ready') return null
    const d = analysis.model.defensiveStats
    const attributes: BuilderContext['attributes'] = {
      ...(d?.strength !== undefined ? { str: d.strength } : {}),
      ...(d?.dexterity !== undefined ? { dex: d.dexterity } : {}),
      ...(d?.intelligence !== undefined ? { int: d.intelligence } : {}),
    }
    return {
      slotId,
      equipped: raw ? analyzeItem(raw, tiersState.tiers, analysis.defense) : null,
      equippedRaw: raw,
      tiers: tiersState.tiers,
      catalog,
      defense: analysis.defense,
      ...(Object.keys(attributes).length ? { attributes } : {}),
    }
  }, [tiersState, catalog, raw, slotId, analysis.defense, analysis.model.defensiveStats])

  const signature = planSignature(raw)
  const block = ctx ? builderBlock(ctx) : null

  // The saved plan for this slot, when it was made for this very item; else the equipped item itself.
  // A reference build reads and saves no plans: its edits last only while it is open.
  const personal = useCharacterSlot() === 'personal'
  const [state, setState] = useState<BuilderState | null>(null)
  useEffect(() => {
    if (!ctx || block || state) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- seeded once, when the data this needs has loaded
    setState((personal ? readPlan(itemBuilderStore.get(), slotId, signature) : null) ?? initialState(ctx))
  }, [ctx, block, state, slotId, signature, personal])

  const [dropped, setDropped] = useState<string[]>([])
  const update = (next: BuilderState) => {
    if (!ctx) return
    const norm = normalizeState(ctx, next)
    setDropped(norm.dropped)
    setState(norm.state)
    if (personal) savePlan(slotId, signature, norm.state)
  }
  const replan = (over: Partial<BuilderState>) => {
    if (!ctx || !state) return
    const base = { ...state, ...over }
    update({ ...base, lines: planLines(ctx, base, base.mode).lines })
  }

  const result = useMemo(() => (ctx && state ? evaluate(ctx, state) : null), [ctx, state])
  const notes = useMemo(() => (ctx && state ? planLines(ctx, state, state.mode).notes : []), [ctx, state])

  const tradeMap = useTradeMap(!!result)
  const trade = result && tradeMap ? builderTradeLink(result, tradeMap, league || TRADE_LEAGUE) : null

  // The dialog
  useLayoutEffect(() => {
    const dlg = ref.current
    if (!dlg) return
    if (!dlg.open) dlg.showModal()
    return () => {
      if (dlg.open) dlg.close()
    }
  }, [])
  const trap = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.key !== 'Tab') return
    const items = [...(ref.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])]
    if (!items.length) return
    const first = items[0]!
    const last = items[items.length - 1]!
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  const title = slot?.label ?? 'Item'
  const equippedName = raw ? raw.name || raw.baseType : 'Nothing equipped'

  return (
    <dialog
      ref={ref}
      className="ib-sheet"
      aria-labelledby="ib-title"
      data-testid="item-builder"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onKeyDown={trap}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="ib-body">
        <header className="ib-head">
          <div className="min-w-0">
            <p className="label-metric">Item builder · {title}</p>
            <h4 id="ib-title" className="title-sentence ib-title truncate" title={equippedName}>
              {equippedName}
            </h4>
          </div>
          <Button onClick={onClose} data-autofocus>
            Close
          </Button>
        </header>

        {stale ? (
          <p className="ib-block" role="status" data-testid="ib-stale">
            {stale}
          </p>
        ) : tiersState.status === 'error' ? (
          <p className="ib-block" role="status">
            The affix data didn&apos;t load, so the builder can&apos;t list mods.
          </p>
        ) : !ctx || (!catalog && !block) ? (
          <p className="text-sm text-ink-mute">Loading affix and base data…</p>
        ) : block ? (
          <p className="ib-block" role="status">
            {block}
          </p>
        ) : !state || !result ? (
          <p className="text-sm text-ink-mute">Loading…</p>
        ) : (
          <Builder
            ctxKey={signature}
            state={state}
            result={result}
            notes={notes}
            dropped={dropped}
            onMode={(mode: BuilderMode) => replan({ mode })}
            onShare={(defence: DefenceShare) => replan({ defence })}
            onFill={(fillResistances: boolean) => replan({ fillResistances })}
            onBase={(base: string) => update({ ...state, base })}
            onLine={(index: number, modId: string | null) => update({ ...state, lines: state.lines.map((l, i) => (i === index ? modId : l)) })}
            onReset={() => {
              const start = initialState(ctx)
              setDropped([])
              setState(start)
              if (personal) savePlan(slotId, signature, start)
            }}
            tradeUrl={trade?.url ?? null}
            tradeUnmapped={trade?.unmapped.length ?? 0}
            tradeReady={tradeMap !== null}
            damage={<Damage pobCode={pobCode} slotName={slot?.pobSlot ?? null} itemText={result.itemText} planKey={`${slotId}|${state.base}|${state.lines.join(',')}`} />}
          />
        )}
      </div>
    </dialog>
  )
}

function Builder({
  state,
  result,
  notes,
  dropped,
  onMode,
  onShare,
  onFill,
  onBase,
  onLine,
  onReset,
  tradeUrl,
  tradeUnmapped,
  tradeReady,
  damage,
}: {
  ctxKey: string
  state: BuilderState
  result: ReturnType<typeof evaluate>
  notes: string[]
  dropped: string[]
  onMode: (m: BuilderMode) => void
  onShare: (d: DefenceShare) => void
  onFill: (b: boolean) => void
  onBase: (base: string) => void
  onLine: (index: number, modId: string | null) => void
  onReset: () => void
  tradeUrl: string | null
  tradeUnmapped: number
  tradeReady: boolean
  damage: React.ReactNode
}) {
  const prefixes = result.lines.filter((l) => l.kind === 'prefix')
  const suffixes = result.lines.filter((l) => l.kind === 'suffix')
  const lockedFor = (kind: 'prefix' | 'suffix') => result.locked.filter((l) => l.kind === kind)
  const stepIndex = DEFENCE_STEPS.indexOf(state.defence)

  const lineRow = (l: (typeof result.lines)[number]) => {
    const choiceValue = l.modId ? l.group! : NONE
    return (
      <li key={l.index} className="ib-line" data-changed={l.changed || undefined} data-testid={`ib-line-${l.index}`}>
        <label className="ib-field">
          <span className="ib-field-label">
            {cap(l.kind)} {l.index + 1 - (l.kind === 'suffix' ? prefixes.length : 0)}
            {l.changed ? <i className="ib-changed"> · changed</i> : null}
          </span>
          <Select
            aria-label={`${cap(l.kind)} ${l.index + 1 - (l.kind === 'suffix' ? prefixes.length : 0)} mod`}
            value={choiceValue}
            onChange={(e) => {
              if (e.target.value === NONE) return onLine(l.index, null)
              const pick = l.choices.find((c) => c.group === e.target.value)
              if (pick) onLine(l.index, pick.modId)
            }}
          >
            <option value={NONE}>Empty</option>
            {l.choices.map((c, i) => (
              <option key={c.group} value={c.group}>
                {l.choices.length > 3 && l.group === c.group && i === 0 ? 'Current: ' : ''}
                {c.text ?? c.group}
                {c.closes > 0 ? ` (closes ${c.closes}% resistance)` : ''}
              </option>
            ))}
          </Select>
        </label>
        {l.modId ? (
          <label className="ib-field">
            <span className="ib-field-label">Tier</span>
            <Select
              aria-label={`${cap(l.kind)} ${l.index + 1 - (l.kind === 'suffix' ? prefixes.length : 0)} tier`}
              value={l.modId}
              onChange={(e) => onLine(l.index, e.target.value)}
            >
              {l.tierOptions.map((t) => (
                <option key={t.modId} value={t.modId}>
                  {`T${t.tier} · item level ${t.ilvl}${t.reachable ? '' : ' (above this item)'} · ${t.text ?? ''}`}
                </option>
              ))}
            </Select>
          </label>
        ) : null}
      </li>
    )
  }

  return (
    <>
      {result.replacement ? (
        <p className="ib-note" data-tone="warn" data-testid="ib-replacement">
          {result.replacement}
        </p>
      ) : null}

      <div className="ib-controls">
        <Segmented
          kind="toggle"
          label="Plan"
          options={[
            { value: 'next', label: 'Next step' },
            { value: 'best', label: 'Best' },
          ]}
          value={state.mode}
          onChange={onMode}
        />
        <div className="ib-share">
          <label htmlFor="ib-share-range" className="ib-share-label">
            <span>Defence {pct(state.defence)}</span>
            <span>Offence {pct(100 - state.defence)}</span>
          </label>
          <Range
            id="ib-share-range"
            min={0}
            max={4}
            step={1}
            value={stepIndex}
            aria-valuetext={`Defence ${state.defence} percent, offence ${100 - state.defence} percent`}
            onChange={(e) => onShare(DEFENCE_STEPS[Number(e.target.value)]!)}
          />
        </div>
        <label className="ib-check">
          <input type="checkbox" checked={state.fillResistances} onChange={(e) => onFill(e.target.checked)} />
          Fill missing resistances first
        </label>
        <p className="ib-hint">Changing the mode, share or resistance setting makes a fresh plan and replaces hand picks.</p>
      </div>

      <label className="ib-field">
        <span className="ib-field-label">Base</span>
        <Select aria-label="Base" value={state.base} onChange={(e) => onBase(e.target.value)}>
          {result.baseChoices.length === 0 ? <option value={state.base}>{state.base || 'Unknown base'}</option> : null}
          {result.baseChoices.map((b) => (
            <option key={b.name} value={b.name}>
              {b.name}
              {b.current ? ' (current)' : ''}
              {b.req.level ? ` · level ${b.req.level}` : ''}
              {b.armour ? ` · ${Object.entries(b.armour).filter(([k]) => k !== 'Ward').map(([k, v]) => `${v} ${k === 'EnergyShield' ? 'ES' : k}`).join(', ')}` : ''}
              {b.implicit[0] ? ` · ${b.implicit[0].replace(/\((-?\d+)-(-?\d+)\)/g, '$1-$2')}` : ''}
              {b.unmetAttributes.length ? ` · needs ${b.unmetAttributes.map((u) => `${u.need} ${u.attribute.slice(0, 3)}`).join(', ')}` : ''}
            </option>
          ))}
        </Select>
      </label>

      <section aria-label="Prefixes">
        <h5 className="label-metric">Prefixes</h5>
        <ul className="ib-lines">
          {prefixes.map(lineRow)}
          {lockedFor('prefix').map((l, i) => (
            <li key={`lp${i}`} className="ib-locked">
              {l.text} <i>(kept: not a craftable affix)</i>
            </li>
          ))}
        </ul>
      </section>
      <section aria-label="Suffixes">
        <h5 className="label-metric">Suffixes</h5>
        <ul className="ib-lines">
          {suffixes.map(lineRow)}
          {lockedFor('suffix').map((l, i) => (
            <li key={`ls${i}`} className="ib-locked">
              {l.text} <i>(kept: not a craftable affix)</i>
            </li>
          ))}
        </ul>
      </section>
      {result.locked.some((l) => l.kind === null) ? (
        <p className="ib-note">Some lines on this item couldn&apos;t be identified as prefix or suffix, so the free slots may be overstated.</p>
      ) : null}
      {dropped.length ? (
        <p className="ib-note" data-tone="warn" role="status">
          Removed: {dropped.join('; ')}.
        </p>
      ) : null}

      <section className="ib-result" aria-label="What changes" data-testid="ib-result">
        <h5 className="label-metric">What changes</h5>
        {result.changes.length ? (
          <ul className="ib-changes">
            {result.changes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-dim">{notes[0] ?? 'Same as the equipped item.'}</p>
        )}
        <table className="ib-resist">
          <caption className="sr-only">Resistances before and after</caption>
          <thead>
            <tr>
              <th scope="col">Resistance</th>
              <th scope="col">Now</th>
              <th scope="col">After</th>
            </tr>
          </thead>
          <tbody>
            {result.resistances.map((r) => (
              <tr key={r.type} data-short={r.underAfter > 0 || undefined}>
                <th scope="row">{cap(r.type)}</th>
                <td>
                  {pct(Math.min(r.before, r.max))}
                  {r.underBefore > 0 ? ` (${Math.ceil(r.underBefore)} short)` : ''}
                </td>
                <td>
                  {pct(Math.min(r.after, r.max))}
                  {r.underAfter > 0 ? ` (${Math.ceil(r.underAfter)} short)` : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {result.warnings.map((w) => (
          <p key={w} className="ib-note" data-tone="warn" data-testid="ib-warning">
            {w}
          </p>
        ))}
        <p className="ib-hint">
          Lines are counted at the lowest roll of their range.
          {result.requiredItemLevel !== null ? ` This plan needs item level ${result.requiredItemLevel}${result.itemLevel !== null ? ` (the equipped item is ${result.itemLevel})` : ''}.` : ''}
        </p>
        {[...new Set(result.notes)].map((n) => (
          <p key={n} className="ib-hint">
            {n}
          </p>
        ))}
        {damage}
      </section>

      <footer className="ib-foot">
        {tradeUrl ? (
          <a href={tradeUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary" data-testid="ib-trade">
            Search trade
          </a>
        ) : (
          <Button variant="primary" disabled data-testid="ib-trade">
            {tradeReady ? 'No trade search for these lines' : 'Search trade'}
          </Button>
        )}
        <Button variant="ghost" onClick={onReset}>
          Reset to equipped
        </Button>
        {tradeUrl && tradeUnmapped ? <p className="ib-hint">{tradeUnmapped} line{tradeUnmapped === 1 ? '' : 's'} have no trade id and aren&apos;t in the search. The search wants all but one of the rest.</p> : null}
      </footer>
    </>
  )
}

type DamageState =
  | { status: 'idle' }
  | { status: 'running' }
  | { status: 'done'; rows: ReturnType<typeof engineDamageChange>['rows']; key: string }
  | { status: 'error'; why: keyof typeof DAMAGE_FAILED; key: string }

/** Why there is no damage figure when the calculator fails. Fixed text: the raw error can hold a URL. */
export const DAMAGE_FAILED = {
  load: 'Damage is unknown: the full calculator couldn’t load. Reload the page to try again.',
  code: 'Damage is unknown: the full calculator couldn’t read this character’s code.',
  plan: 'Damage is unknown: the full calculator couldn’t read this plan.',
  run: 'Damage is unknown: the full calculator stopped before it finished. Try again, or reload the page.',
} as const

const dps = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : String(Math.round(n)))

/** One skill's line: a percentage only where the same skill is on both sides. */
export function damageChangeText(r: ReturnType<typeof engineDamageChange>['rows'][number]): string {
  if (r.ambiguous) return 'set up more than once here, so the change can’t be matched'
  if (r.before === null) return `added, ${dps(r.after!)}`
  if (r.after === null) return `removed, was ${dps(r.before)}`
  return `${dps(r.before)} → ${dps(r.after)}${r.pct !== null ? ` (${r.pct >= 0 ? '+' : ''}${r.pct.toFixed(1)}%)` : ''}`
}

/** Damage for the plan: unknown without a PoB code, calculated on request with the PoB engine. */
export function Damage({ pobCode, slotName, itemText, planKey }: { pobCode: string | null; slotName: string | null; itemText: string | null; planKey: string }) {
  const status = usePobEngineStatus()
  const [calc, setCalc] = useState<DamageState>({ status: 'idle' })
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])
  // A different plan makes the last answer stale: show it again as unknown.
  const shown = (calc.status === 'done' || calc.status === 'error') && calc.key !== planKey ? ({ status: 'idle' } as const) : calc

  const baseline: PobEngineResult | null = status.status === 'ready' ? status.result : null
  const why = !pobCode
    ? 'Damage is unknown: this character has no PoB code, and damage is only calculated from one.'
    : status.status === 'unsupported'
      ? 'Damage is unknown: the code’s passive tree is not the engine’s.'
      : status.status === 'mismatch'
        ? 'Damage is unknown: the PoB engine is being updated to the site’s data.'
        : status.status === 'unclear'
          ? 'Damage is unknown: the code doesn’t show whether its quest rewards are counted.'
        : status.status === 'off'
          ? 'Damage is unknown: the PoB engine isn’t available on this device.'
          : status.status === 'error'
            ? DAMAGE_FAILED.load
            : status.status === 'tap'
              ? 'Damage is unknown until the PoB engine has calculated this character.'
              : !baseline
                ? 'The PoB engine is still calculating this character. Damage can be calculated once it has finished.'
                : !itemText || !slotName
                  ? 'Damage is unknown: this plan can’t be written into the code.'
                  : null

  const run = async () => {
    if (why || !pobCode || !baseline || !itemText || !slotName) return
    abort.current?.abort()
    const ctrl = new AbortController()
    abort.current = ctrl
    setCalc({ status: 'running' })
    try {
      const edited = await replaceSlotItem(pobCode, slotName as Parameters<typeof replaceSlotItem>[1], itemText)
      const result = await calcEditedCode(pobCode, edited, ctrl.signal)
      const change = engineDamageChange(baseline, result)
      if (ctrl.signal.aborted) return
      setCalc(change.error ? { status: 'error', why: baseline.snapshot.loadError ? 'code' : 'plan', key: planKey } : { status: 'done', rows: change.rows, key: planKey })
    } catch (err) {
      if ((err as Error).name === 'AbortError' || ctrl.signal.aborted) return
      setCalc({ status: 'error', why: 'run', key: planKey })
    }
  }

  return (
    <div className="ib-damage" data-testid="ib-damage">
      <h5 className="label-metric">Damage</h5>
      {shown.status === 'done' ? (
        shown.rows.length ? (
          <ul className="ib-changes">
            {shown.rows.slice(0, 5).map((r, i) => (
              <li key={`${r.skill}-${i}`}>
                {r.skill}: {damageChangeText(r)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-dim">No skill with damage to compare.</p>
        )
      ) : shown.status === 'running' ? (
        <p className="text-sm text-ink-dim" role="status">
          Calculating with the PoB engine, this can take up to 30 seconds…
        </p>
      ) : shown.status === 'error' ? (
        <p className="ib-note" data-tone="warn" role="status">
          {DAMAGE_FAILED[shown.why]}
        </p>
      ) : (
        <p className="text-sm text-ink-dim">{why ?? 'Not calculated yet. Damage is shown for the lowest rolls of this plan.'}</p>
      )}
      {pobCode && status.status === 'tap' ? <StartEngineButton /> : null}
      {!why && shown.status !== 'running' ? (
        <Button size="sm" onClick={() => void run()} data-testid="ib-calc">
          {shown.status === 'done' ? 'Calculate again' : 'Calculate damage'}
        </Button>
      ) : null}
    </div>
  )
}
