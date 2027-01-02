'use client'

/**
 * Batch 3.3: the Damage tab's per-skill rows. The main skill shows the code's own number (provenance `pob-export`);
 * the other skills show the text mini-calc's estimate, labelled "≈ est." and scaled by how close it came on the main
 * skill (the self-check). When the main skill is off by more than 25% the estimates are hidden, with the Full DPS
 * steps instead, and "show anyway" reveals them labelled unreliable. Under own/none config (`exactOnly`) no estimate
 * is made: only the main skill and the code's Full DPS rows are listed (success criterion 4).
 *
 * The report is read by `useSkillEstimates` in the tab, so the primary skill's panel can tell whether the main skill's
 * "≈ est. mix" is on screen before it points at it. Once Path of Building's engine has calculated the skills, the card
 * above lists each one at PoB's numbers, and this list steps aside (`listSkills` false): only its gem-link findings stay.
 */

import { useEffect, useState } from 'react'
import { SupportCatalog, activeSkillSet, estimateOffence, linkCheck, readPobSnapshotFromCode, type OffenceData, type PobSkillData, type PobSnapshot, type SelfCheckReport } from '@poe2/core'
import { Empty, fmt } from '@/components/ui'
import { loadDataFile } from '@/lib/useDataFile'
import { useRetryableLoad } from '@/lib/dataFailures'

async function loadOffenceData(): Promise<{ data: OffenceData; catalog: SupportCatalog }> {
  const [bases, levels, skills, tree] = await Promise.all([
    loadDataFile<{ bases: OffenceData['bases'] }>('bases.json'),
    loadDataFile<{ actives: OffenceData['skillLevels']; exposure?: OffenceData['exposure'] }>('skill-levels.json'),
    loadDataFile<PobSkillData & { supports: OffenceData['supports'] }>('pob-skills.json'),
    loadDataFile<{ nodes: OffenceData['treeNodes']; treeName: string }>('passive-tree.json'),
  ])
  return { catalog: new SupportCatalog(skills), data: {
    bases: bases.bases,
    skillLevels: levels.actives,
    exposure: levels.exposure,
    skillTypes: skills.actives,
    supports: skills.supports,
    treeNodes: tree.nodes,
    treeName: tree.treeName,
  } }
}

type Loaded = { data: OffenceData; catalog: SupportCatalog; snap: PobSnapshot }

export type SkillEstimates =
  | { status: 'none' }
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'no-data' }
  | { status: 'ready'; report: SelfCheckReport; links: ReturnType<typeof linkCheck>['findings']; showAnyway: () => void }

/**
 * The mini-calc's report for a pasted code. "Show anyway" is held per code, so a new code starts from loading with it
 * off; under own/none config (`exactOnly`) no estimate is made.
 */
export function useSkillEstimates(code: string | null, exactOnly: boolean): SkillEstimates {
  const [loaded, setLoaded] = useState<{ code: string; result: Loaded | 'error' | 'no-data' } | null>(null)
  const [anywayFor, setAnywayFor] = useState<string | null>(null)

  const attempt = useRetryableLoad('skill data', !!code && loaded?.result === 'no-data')

  useEffect(() => {
    if (!code) return
    let live = true
    const fail = (result: 'error' | 'no-data') => () => {
      if (live) setLoaded({ code, result })
    }
    readPobSnapshotFromCode(code).then(
      (snap) => loadOffenceData().then(({ data, catalog }) => live && setLoaded({ code, result: { data, catalog, snap } }), fail('no-data')),
      fail('error'),
    )
    return () => {
      live = false
    }
  }, [code, attempt])

  if (!code) return { status: 'none' }
  if (loaded?.code !== code) return { status: 'loading' }
  if (loaded.result === 'error' || loaded.result === 'no-data') return { status: loaded.result }
  const { snap, data, catalog } = loaded.result
  return {
    status: 'ready',
    report: estimateOffence(snap, data, { showAnyway: anywayFor === code, exactOnly }),
    links: linkCheck(activeSkillSet(snap)?.groups ?? [], catalog).findings,
    showAnyway: () => setAnywayFor(code),
  }
}

function LinkFindings({ links }: { links: Extract<SkillEstimates, { status: 'ready' }>['links'] }) {
  return (
    <ul className="mt-3 space-y-1" aria-label="Gem links to fix" data-link-check>
      {links.map((f) => (
        <li key={`${f.group}-${f.support}`} className="text-sm leading-relaxed text-ink">{f.text}</li>
      ))}
    </ul>
  )
}

/**
 * The modifier lines the estimate couldn't read. They are every unread line on the character, not only ones that apply
 * to this skill, so nothing here says a line changes the figure.
 */
function LeftOut({ lines }: { lines: string[] }) {
  const unique = [...new Set(lines)]
  const list = (part: string[]) => (
    <ul className="list-disc pl-4">
      {part.map((l) => (
        <li key={l} className="break-words">{l}</li>
      ))}
    </ul>
  )
  return (
    <div className="mt-1 text-xs leading-relaxed text-ink-mute" data-left-out={unique.length}>
      <p>Some modifiers were left out:</p>
      {list(unique.slice(0, 3))}
      {unique.length > 3 ? (
        <details>
          <summary className="cursor-pointer py-2 underline">Show all {unique.length}</summary>
          {list(unique.slice(3))}
        </details>
      ) : null}
    </div>
  )
}

export function DamageEstimates({ estimates: est, listSkills = true, calculating = false }: { estimates: SkillEstimates; listSkills?: boolean; calculating?: boolean }) {
  if (est.status === 'none') return null
  if (!listSkills) {
    // PoB's engine has listed every skill above; only the gem-link findings are this section's own.
    if (est.status !== 'ready' || !est.links.length) return null
    return (
      <section data-surface="data" className="card p-4 sm:p-5" data-estimates="superseded" aria-labelledby="gem-links-title">
        <h3 id="gem-links-title" className="h3">Gem links to fix</h3>
        <LinkFindings links={est.links} />
      </section>
    )
  }
  if (est.status === 'loading') return <p className="text-sm text-ink-dim" data-estimates="loading">Reading every skill…</p>
  if (est.status === 'no-data') return <Empty>Skill estimates need data that did not load.</Empty>
  if (est.status === 'error') return <Empty>Skill estimates could not be read from this code.</Empty>
  const { report, links } = est
  return (
    <section data-surface="data" className="card p-4 sm:p-5" data-estimates={report.state} aria-labelledby="skill-estimates-title">
      <h3 id="skill-estimates-title" className="h3">Damage per skill</h3>
      {report.skills.some((s) => (s.label || s.mix?.length) && s.unread.length) ? (
        <p className="mt-1 text-xs leading-relaxed text-ink-dim">An estimate leaves out modifiers this site can’t read. A listed line may not affect that skill.</p>
      ) : null}
      <ul className="mt-2">
        {report.skills.map((s) => (
          <li key={s.group} className="flex items-start justify-between gap-3 border-b border-line/60 py-1.5 last:border-b-0" data-skill-row={s.name} data-main={s.group === report.mainGroup || undefined}>
            <div className="min-w-0">
              <div className="text-sm text-ink">
                {s.name}
                {s.groups && s.groups.length > 1 ? <span className="ml-2 text-xs text-ink-mute" data-skill-groups={s.groups.length}>{s.groups.length} groups</span> : null}
              </div>
              {s.value === null && s.reason ? <p className="text-xs leading-relaxed text-ink-mute">{s.reason}</p> : null}
              {s.value !== null && s.mix?.length ? (
                <p className="tabular text-xs leading-relaxed text-ink-mute" data-damage-mix data-provenance="estimate">
                  {s.mix.map((m) => `${m.type[0]!.toUpperCase()}${m.type.slice(1)} ${Math.round(m.percent)}%`).join(' · ')} <span>(≈ est. mix)</span>
                </p>
              ) : null}
              {s.value !== null && (s.label || s.mix?.length) && s.unread.length ? <LeftOut lines={s.unread} /> : null}
            </div>
            <div className="text-right">
              {s.value !== null ? <div className="tabular text-sm text-ink" data-outline-field data-provenance={s.label ? 'estimate' : 'pob-export'}>{fmt(Math.round(s.value))}</div> : <div className="text-xs text-ink-mute">not shown</div>}
              {s.value !== null ? <div className="text-[length:var(--fs-11)] text-ink-mute">{s.label ?? 'from your code'}</div> : null}
            </div>
          </li>
        ))}
      </ul>
      {links.length ? <LinkFindings links={links} /> : null}
      {/* How to get every skill's figure is advice only once the engine isn't already fetching them. */}
      {report.fullDpsHint && !calculating ? (
        <div className="mt-3 text-xs leading-relaxed text-ink-dim" data-full-dps-hint>
          <p>{report.fullDpsHint}</p>
          {report.state === 'hidden' ? <button type="button" className="mt-1 underline" onClick={est.showAnyway}>Show anyway</button> : null}
        </div>
      ) : null}
    </section>
  )
}
