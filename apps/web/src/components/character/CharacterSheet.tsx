'use client'

/**
 * The character sheet (Batch 1): the code decoded into the sections of poe.ninja's old character page. Every figure is
 * a field with its provenance, or "missing" with the reason, so no category is ever blank. The plain view lists the
 * sections; Pro detail adds roll ranges, tiers and every PlayerStat the code carries.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  buildCharacterOutline,
  analyzeItem,
  readPobSnapshotFromCode,
  type Analysis,
  type CharacterOutline,
  type ItemAnalysis,
  type OutlineConfigMode,
  type OutlineBox,
  type OutlineField,
  type OutlineItem,
  type OutlineNinjaFill,
  type PobSnapshot,
  type PassiveTree,
  type StatBreakdown,
} from '@poe2/core'
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge'
import { ProToggle } from '@/components/shared/ProToggle'
import { Chevron } from '@/components/shared/Accordion'
import { Button } from '@/components/shared/controls'
import { useSay } from '@/lib/characterSlot'
import { usePrefs } from '@/hooks/usePrefs'
import type { ModTiersState } from '@/lib/useModTiers'
import type { PassiveTreeState } from '@/lib/usePassiveTree'
import { characterShareLink } from '@/lib/pobLink'
import { SHIPPED_DATA_VERSION } from '@/lib/constants'
import { downloadText, fmt, gemsOf, outlineToHtml, outlineToMarkdown, screenFreshness, screenValue, sheetFileName, sourceOf, valueText, type SheetExtras } from '@/lib/sheetExport'
import { diffOutlines } from '@/lib/outlineDiff'
import pobCalcLock from '../../../pob-calc.lock.json'

/** What the sheet needs to know about the paste behind the character. */
export interface OutlineInput {
  code: string
  box: OutlineBox
  config: OutlineConfigMode
  name: string | null
  /** poe.ninja's values for rows the code cannot carry, from a hand-off's model (`buildNinjaFill`). */
  ninja?: OutlineNinjaFill
}

/** The Sheet's search text and each stat's breakdown, shared with every field without threading props. */
const SheetCtx = createContext<{ query: string; why: Map<string, StatBreakdown>; open: ReadonlySet<string>; toggle: (id: string, open: boolean) => void }>({
  query: '',
  why: new Map(),
  open: new Set(),
  toggle: () => {},
})

/** Folded, the sheet is an index of its sections; these start open (CHAR-16). */
const FIRST_OPEN = ['sheet-identity', 'sheet-notes', 'sheet-config', 'sheet-character']

/** Outline keys whose figure has a per-source breakdown (`analysis.breakdowns`, read from the code's lines or poe.ninja). */
const WHY_KEYS: Record<string, string> = {
  life: 'life', energyShield: 'energyShield', mana: 'mana', spirit: 'spirit', armour: 'armour', evasion: 'evasionRating',
  fireResist: 'fireResistance', coldResist: 'coldResistance', lightningResist: 'lightningResistance', chaosResist: 'chaosResistance',
}

function Why({ b }: { b: StatBreakdown }) {
  const parts = b.contributions.filter((c) => c.value !== 0).map((c) => `${c.source.itemName ?? (c.source.label || c.source.kind)} ${c.value > 0 ? '+' : ''}${fmt(c.value)}${c.modKind === 'increased' ? '% increased' : ''}`)
  return (
    <details className="w-full text-xs text-ink-mute" data-testid="sheet-why">
      <summary className="cursor-pointer">Why this number</summary>
      <p className="mt-1">
        base {fmt(b.base)} · {fmt(b.inc)}% increased{b.more !== 1 ? ` · ×${fmt(b.more)} more` : ''} → {fmt(b.total)}
        {b.cap !== null ? ` (cap ${fmt(b.cap)})` : ''}
      </p>
      <ul className="mt-1 text-ink-dim">
        {parts.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
    </details>
  )
}

const matches = (q: string, ...texts: string[]) => !q || texts.some((t) => t.toLowerCase().includes(q))

function Field({ f, label }: { f: OutlineField<unknown>; label?: string }) {
  const { query, why } = useContext(SheetCtx)
  const missing = f.provenance === 'missing'
  if (!matches(query, label ?? f.label, valueText(f))) return null
  const b = missing ? undefined : why.get(f.key)
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-line/60 py-1.5 text-sm last:border-b-0">
      <dt className="text-ink-dim">{label ?? f.label}</dt>
      <dd
        data-outline-field={f.key}
        data-provenance={f.provenance}
        data-stat={f.provenance === 'pob-export' ? f.stat : undefined}
        className={`tabular flex min-w-0 flex-wrap items-center justify-end gap-2 ${missing ? 'text-ink-mute' : 'text-ink'}`}
      >
        <span className="min-w-0 break-words">{screenValue(f)}</span>
        {missing ? null : <ProvenanceBadge provenance={f.provenance} />}
      </dd>
      {b ? (
        <dd className="w-full">
          <Why b={b} />
        </dd>
      ) : null}
    </div>
  )
}

const fieldHit = (q: string) => (f: OutlineField<unknown>) => matches(q, f.label, valueText(f))

/** One section. A search opens every section that has a match (`hit`) and hides the rest, whatever was open before. */
function Group({ id, title, note, about, hit = true, children }: { id: string; title: string; note?: string; about?: string; hit?: boolean; children: React.ReactNode }) {
  const { query, open, toggle } = useContext(SheetCtx)
  if (query && !hit) return null
  return (
    <details
      open={!!query || open.has(id)}
      onToggle={(e) => {
        if (!query) toggle(id, e.currentTarget.open)
      }}
      id={id}
      aria-labelledby={`${id}-title`}
      data-sheet-group
      data-surface="data"
      className="card group"
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
        <Chevron />
        <h3 id={`${id}-title`} className="flex-1 text-sm font-semibold text-ink">
          {title}
        </h3>
        {about ? <span className="tabular text-xs text-ink-mute group-open:hidden">{about}</span> : null}
      </summary>
      <div className="dbody border-t border-line">
        {note ? <p className="mb-2 text-xs leading-relaxed text-ink-dim">{note}</p> : null}
        {children}
      </div>
    </details>
  )
}

function Fields({ fields }: { fields: OutlineField<unknown>[] }) {
  return (
    <dl>
      {fields.map((f) => (
        <Field key={f.key} f={f} />
      ))}
    </dl>
  )
}

function ItemCard({ item, pro }: { item: OutlineItem; pro: boolean }) {
  return (
    <li className="border-b border-line/60 py-2 last:border-b-0">
      <p className="text-sm text-ink">
        <span className="text-ink-dim">{item.slot}: </span>
        <span data-outline-field={item.name.key} data-provenance={item.name.provenance}>
          {valueText(item.name)}
        </span>
        {item.base.provenance !== 'missing' && item.base.value !== item.name.value ? (
          <span className="text-ink-mute"> · {valueText(item.base)}</span>
        ) : null}
        {item.corrupted ? <span className="text-danger"> · corrupted</span> : null}
      </p>
      <ul className="mt-1 space-y-0.5 pl-3 text-xs">
        {item.lines.map((l) => (
          <li key={l.text.key} className="text-ink-dim">
            <span data-outline-field={l.text.key} data-provenance={l.text.provenance}>
              {valueText(l.text)}
            </span>
            {pro ? (
              <>
                {' '}
                <span data-outline-field={l.range.key} data-provenance={l.range.provenance} className="text-ink-mute">
                  [{valueText(l.range)}]
                </span>{' '}
                <span data-outline-field={l.tier.key} data-provenance={l.tier.provenance} className="text-ink-mute">
                  [{l.tier.provenance === 'missing' ? valueText(l.tier) : `tier ${l.tier.value}`}]
                </span>
              </>
            ) : null}
          </li>
        ))}
      </ul>
    </li>
  )
}

export function CharacterSheet({
  input,
  analysis,
  tiersState,
  treeState,
}: {
  input: OutlineInput | null
  analysis: Analysis
  tiersState: ModTiersState
  treeState: PassiveTreeState
}) {
  const say = useSay()
  const { proDetail } = usePrefs()
  const [snap, setSnap] = useState<PobSnapshot | null>(null)
  const [error, setError] = useState<string | null>(null)
  const code = input?.code ?? null

  useEffect(() => {
    if (!code) return
    let live = true
    void readPobSnapshotFromCode(code).then(
      (s) => live && setSnap(s),
      (e: Error) => live && setError(e.message),
    )
    return () => {
      live = false
    }
  }, [code])

  const tree = treeState.status === 'ready' ? treeState.tree : null
  const items = useMemo<ItemAnalysis[] | null>(
    () =>
      tiersState.status === 'ready'
        ? analysis.items.filter((i) => i.active).map((i) => analyzeItem(i, tiersState.tiers, analysis.defense))
        : null,
    [tiersState, analysis],
  )
  const outline = useMemo<CharacterOutline | null>(
    () => (snap && input ? buildCharacterOutline(snap, { box: input.box, config: input.config, tree, items, ...(input.name ? { name: input.name } : {}), ...(input.ninja ? { ninja: input.ninja } : {}) }) : null),
    [snap, input, tree, items],
  )

  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(FIRST_OPEN))
  const [allOpen, setAllOpen] = useState(false)
  const toggle = useCallback((id: string, on: boolean) => {
    setOpen((prev) => {
      if (prev.has(id) === on) return prev
      const next = new Set(prev)
      if (on) next.add(id)
      else next.delete(id)
      return next
    })
  }, [])
  const why = useMemo(() => {
    const m = new Map<string, StatBreakdown>()
    for (const [k, bk] of Object.entries(WHY_KEYS)) {
      const b = analysis.breakdowns.byKey.get(bk)
      if (b && b.contributions.length && !analysis.breakdowns.unreproduced?.has(bk)) m.set(k, b)
    }
    return m
  }, [analysis])
  const extras = (): SheetExtras => ({
    shareLink: input ? characterShareLink(window.location.href, { url: null, code: input.code, box: input.box, config: input.config, ninja: input.ninja }) : null,
    dataRevision: SHIPPED_DATA_VERSION?.dataRevision ?? null,
    pobPin: (pobCalcLock as { pinCommit?: string }).pinCommit ?? null,
    engine: analysis.engine?.pobVersion ?? null,
    generatedAt: new Date().toISOString(),
  })
  const [copied, setCopied] = useState<string | null>(null)

  if (!input) {
    return (
      <p className="text-sm text-ink-dim" data-testid="sheet-needs-code">
        The sheet reads a Path of Building code. Paste one in either code box to see it.
      </p>
    )
  }
  if (error) return <p role="alert" className="text-sm text-danger">Could not read that code: {error}</p>
  if (!outline) return <p className="text-sm text-ink-dim">Reading the code…</p>

  const o = outline
  const q = query.trim().toLowerCase()
  const has = fieldHit(q)
  const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`
  const skillHit = (g: CharacterOutline['skills'][number]) => matches(q, g.label, gemsOf(g)) || [g.dps, ...g.stats].some(has)
  const itemHit = (it: OutlineItem) => matches(q, it.slot, valueText(it.name), valueText(it.base), ...it.lines.map((l) => valueText(l.text)))
  const mainSkill: OutlineField<unknown>[] = [o.mainSkill.name, ...o.mainSkill.stats, o.mainSkill.damageMix]
  const treeFields: OutlineField<unknown>[] = [...o.tree.points, ...o.tree.keystones, ...o.tree.ascendancyNodes]
  const groupIds = ['sheet-identity', 'sheet-notes', 'sheet-config', 'sheet-character', 'sheet-defensive', 'sheet-recovery', 'sheet-main-skill', 'sheet-skills', 'sheet-equipment', 'sheet-utility', 'sheet-tree', 'sheet-quests', 'sheet-missing']
  const unique = new Map(o.missing.map((m) => [m.key, m]))
  const missing = [...unique.values()].filter((m) => proDetail || !/\.(range|tier)$/.test(m.key))
  const copyMd = async () => {
    try {
      await navigator.clipboard.writeText(outlineToMarkdown(o, extras()))
      setCopied('Markdown copied')
    } catch {
      setCopied('Could not copy — use Download')
    }
    window.setTimeout(() => setCopied(null), 2500)
  }
  return (
    <SheetCtx.Provider value={{ query: q, why, open, toggle }}>
    <div className="grid-cards" data-testid="character-sheet" data-box={o.box} data-config={o.configMode}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-dim">
          {sourceOf(o)}
        </p>
        <ProToggle />
      </div>
      <p className="text-xs text-ink-mute" data-testid="sheet-freshness">
        {screenFreshness(extras())}
      </p>
      <div className="flex flex-wrap items-center gap-2" data-testid="sheet-export">
        <Button size="sm" onClick={() => downloadText(sheetFileName(o, 'html'), 'text/html', outlineToHtml(o, extras(), input.code))}>
          Download sheet
        </Button>
        <Button size="sm" onClick={() => downloadText(sheetFileName(o, 'md'), 'text/markdown', outlineToMarkdown(o, extras()))}>
          Markdown
        </Button>
        <Button size="sm" onClick={() => void copyMd()}>
          Copy Markdown
        </Button>
        <Button
          size="sm"
          onClick={() => {
            setOpen(new Set(allOpen ? FIRST_OPEN : groupIds))
            setAllOpen(!allOpen)
          }}
        >
          {allOpen ? 'Fold sections' : 'Open all sections'}
        </Button>
        <span role="status" className="text-[length:var(--fs-11)] text-ink-mute">
          {copied}
        </span>
      </div>
      <label className="flex items-center gap-2 text-xs text-ink-dim">
        <span>Find</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="life, fire, Storm Wave…"
          className="min-h-11 min-w-0 flex-1 rounded-md border border-line bg-[var(--data-fill)] px-2 py-1 text-sm text-ink"
          data-testid="sheet-search"
        />
      </label>

      <Group id="sheet-identity" title="Character" hit={Object.values(o.identity).some(has)}>
        <Fields fields={Object.values(o.identity)} />
      </Group>

      {o.notes.provenance !== 'missing' ? (
        <Group id="sheet-notes" title="Build notes" note="Written by the build's author, shown as plain text." hit={matches(q, valueText(o.notes))}>
          {/* A text node, never HTML: the notes are someone else's text (PB-15 row 11). */}
          <pre
            data-outline-field="notes"
            data-provenance={o.notes.provenance}
            className="max-h-72 overflow-auto whitespace-pre-wrap break-words py-1.5 font-sans text-sm text-ink"
          >
            {o.notes.value}
          </pre>
        </Group>
      ) : null}

      <Group id="sheet-config" title="What the numbers assume" note={say(o.config.statement)} hit={o.config.settings.some(has)}>
        {o.config.settings.length ? <Fields fields={o.config.settings} /> : null}
      </Group>

      {(['character', 'defensive', 'recovery'] as const).map((k) => (
        <Group key={k} id={`sheet-${k}`} title={`Stats: ${k}`} about={count(o[k].length, 'figure')} hit={o[k].some(has)}>
          <Fields fields={o[k]} />
        </Group>
      ))}

      <Group id="sheet-main-skill" title="Main skill" about={valueText(o.mainSkill.name)} hit={mainSkill.some(has)}>
        <Fields fields={mainSkill} />
      </Group>

      <Group id="sheet-skills" title="Skills" note="DPS shows only where Path of Building computed it." about={count(o.skills.length, 'group')} hit={o.skills.some(skillHit) || o.otherFullDps.some(has)}>
        {o.skills.filter(skillHit).map((g) => (
          <div key={g.index} className="border-b border-line/60 py-1.5 last:border-b-0">
            <dl>
              <Field f={g.dps} label={g.label} />
            </dl>
            <p className="pb-1 text-xs text-ink-mute">
              {gemsOf(g)}
            </p>
            {g.stats.length ? <Fields fields={g.stats} /> : null}
          </div>
        ))}
        {o.otherFullDps.some(has) ? (
          <div className="py-1.5" data-testid="sheet-other-full-dps">
            <p className="text-xs text-ink-mute">Other Full DPS rows in the code (sub-skills no group names):</p>
            <Fields fields={o.otherFullDps} />
          </div>
        ) : null}
      </Group>

      {(
        [
          ['equipment', 'Equipment', o.equipment],
          ['utility', 'Flasks and charms', o.utility],
        ] as const
      ).map(([id, title, list]) =>
        list.length ? (
          <Group key={id} id={`sheet-${id}`} title={title} about={count(list.length, 'item')} hit={list.some(itemHit)}>
            <ul>
              {list.filter(itemHit).map((it) => (
                <ItemCard key={it.slot} item={it} pro={proDetail} />
              ))}
            </ul>
          </Group>
        ) : null,
      )}

      <Group id="sheet-tree" title="Passive tree" note="Shown, not analysed." about={count(treeFields.length, 'figure')} hit={treeFields.some(has)}>
        <Fields fields={treeFields} />
      </Group>
      <Group id="sheet-quests" title="Quest rewards" about={count(o.config.questRewards.length, 'reward')} hit={o.config.questRewards.some(has)}>
        <Fields fields={o.config.questRewards} />
      </Group>

      <div data-testid="sheet-missing">
        <Group id="sheet-missing" title="What&apos;s missing" note="A code does not carry these. None of them is guessed." about={count(missing.length, 'figure')} hit={missing.some((m) => matches(q, m.label, m.reason))}>
          <ul className="space-y-1 text-xs text-ink-dim">
            {missing.map((m) => (
              <li key={m.key}>
                <span className="text-ink">{m.label}:</span> {m.reason}
              </li>
            ))}
          </ul>
        </Group>
      </div>

      <Compare base={o} input={input} tree={tree} items={items} />

      {proDetail ? (
        <section id="sheet-raw" aria-labelledby="sheet-raw-title" data-surface="data" className="card p-4 sm:p-5">
          <h3 id="sheet-raw-title" className="text-sm font-semibold text-ink">
            Every PlayerStat in the code
          </h3>
          <dl className="mt-2 grid gap-x-6 sm:grid-cols-2">
            {Object.entries(snap!.playerStats).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-line/60 py-1 text-xs">
                <dt className="text-ink-dim">{k}</dt>
                <dd className="tabular text-ink">{fmt(v)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
    </div>
    </SheetCtx.Provider>
  )
}

/** Paste a second code: every number that changed, and each gear slot that differs (same box and config). */
function Compare({ base, input, tree, items }: { base: CharacterOutline; input: OutlineInput; tree: PassiveTree | null; items: ItemAnalysis[] | null }) {
  const [code, setCode] = useState('')
  const [other, setOther] = useState<CharacterOutline | null>(null)
  const [error, setError] = useState<string | null>(null)
  const run = async () => {
    setError(null)
    try {
      const snap = await readPobSnapshotFromCode(code.trim())
      setOther(buildCharacterOutline(snap, { box: input.box, config: input.config, tree, items }))
    } catch (e) {
      setOther(null)
      setError((e as Error).message)
    }
  }
  const diff = other ? diffOutlines(base, other) : null
  const cell = (n: number | null) => (n === null ? '—' : fmt(n))
  return (
    <details id="sheet-compare" data-surface="data" className="card group" data-testid="sheet-compare">
      <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
        <Chevron />
        <h3 className="text-sm font-semibold text-ink">Compare with another build</h3>
      </summary>
      <div className="dbody border-t border-line">
      <textarea
        value={code}
        onChange={(e) => setCode(e.target.value)}
        rows={3}
        className="w-full rounded-md border border-line bg-[var(--data-fill)] p-2 font-mono text-xs text-ink"
        aria-label="Second PoB code to compare"
        placeholder="Paste a second PoB code"
      />
      <Button size="sm" onClick={() => void run()} disabled={!code.trim()}>
        Compare
      </Button>
      {error ? <p role="alert" className="mt-2 text-sm text-danger">{error}</p> : null}
      {diff ? (
        <div className="mt-3 text-sm">
          {diff.stats.length === 0 && diff.gear.length === 0 ? <p className="text-ink-dim">No number or item differs.</p> : null}
          <table className="w-full">
            <caption className="sr-only">This build compared with the pasted build</caption>
            <thead>
              <tr className="border-b border-line text-xs text-ink-mute">
                <th scope="col" className="py-1 text-left font-normal">Stat</th>
                <th scope="col" className="py-1 text-right font-normal">This build</th>
                <th scope="col" className="py-1 text-right font-normal">Pasted</th>
                <th scope="col" className="py-1 text-right font-normal">Change</th>
              </tr>
            </thead>
            <tbody>
              {diff.stats.map((r) => (
                <tr key={`${r.section}:${r.label}`} className="border-b border-line/60">
                  <th scope="row" className="py-1 text-left font-normal text-ink-dim">{r.label}</th>
                  <td className="tabular text-right">{cell(r.a)}</td>
                  <td className="tabular text-right">{cell(r.b)}</td>
                  <td className={`tabular text-right ${r.delta === null ? 'text-ink-mute' : r.delta > 0 ? 'text-good' : 'text-danger'}`}>
                    {r.delta === null ? '' : `${r.delta > 0 ? '+' : ''}${fmt(r.delta)}${r.unit === '%' ? '%' : ''}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {diff.gear.length ? (
            <ul className="mt-2 space-y-0.5 text-xs text-ink-dim">
              {diff.gear.map((g) => (
                <li key={g.slot}>
                  <span className="text-ink">{g.slot}:</span> {g.a ?? '—'} → {g.b ?? '—'}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      </div>
    </details>
  )
}
