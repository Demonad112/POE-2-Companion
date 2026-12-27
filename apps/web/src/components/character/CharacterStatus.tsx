'use client'

import { disabledChecks, driftLabel, type Analysis, type EngineGate } from '@poe2/core'
import { DATA_POB_VERSION, ENGINE_POB_VERSION, playerEngineLine } from '@/lib/pobEngineBrowser'
import { ENGINE_ON, usePobEngineStatus } from '@/lib/usePobEngine'
import { EngineStatus } from './tabs/EngineStatus'
import { Detail } from '@/components/shared/Detail'
import { DataFailures } from '@/components/shared/DataFailures'
import { useSay } from '@/lib/characterSlot'
import { fmt } from '@/components/ui'

/**
 * Web audit C2/C3, under the character banner: which engine and data the result was read with, and what is switched
 * off for this character (core's `disabledChecks`: a newer league line, a tree the data does not cover, the engine
 * not running a pasted code). One row; the reasons, the engine's own line and the line-check note open from it.
 */
export function CharacterStatus({ analysis: a }: { analysis: Analysis }) {
  const status = usePobEngineStatus()
  const say = useSay()
  const pasted = a.source === 'pob-export'
  const engine: EngineGate | null = !pasted
    ? null
    : status.status === 'mismatch'
      ? { kind: 'mismatch', engine: ENGINE_POB_VERSION, data: DATA_POB_VERSION }
      : status.status === 'unsupported'
        ? { kind: 'unsupported', declared: status.declared, shipped: status.shipped }
        : status.status === 'unclear'
          ? { kind: 'quest-rewards' }
          : null
  const groups = disabledChecks(a, engine)
  const line = (
    <span data-testid="engine-line">
      {playerEngineLine({ on: ENGINE_ON })}
    </span>
  )
  const off = [...new Set(groups.flatMap((g) => g.checks))]
  const loading = pasted && status.status === 'loading'
  // An engine that failed says so without a tap.
  const failed = pasted && (status.status === 'error' || (status.status === 'ready' && !!a.engine?.loadError))
  const hasNotes =
    groups.length > 0 ||
    (pasted && (loading || failed || (status.status === 'ready' && !!a.engine) || !!a.reconciliation?.major))
  return (
    <section aria-label="What this check covers" data-testid="character-status" className="char-status">
      {hasNotes ? (
        <details data-testid={groups.length ? 'disabled-checks' : 'character-notes'} open={failed || undefined}>
          <summary>
            {line}
            {off.length ? <span className="cs-off"> · Not checked: {off.join(', ')}</span> : null}
            {loading ? <span> · Calculating…</span> : null}
            <span className="cs-more">Details</span>
          </summary>
          <div className="cs-body">
            {groups.length ? (
              <ul>
                {groups.map((g) => (
                  <li key={g.key} data-group={g.key}>
                    <strong>{g.checks.join(', ')}:</strong> {say(g.reason)}
                  </li>
                ))}
              </ul>
            ) : null}
            <EngineStatus analysis={a} />
            <LineCheckNote analysis={a} />
          </div>
        </details>
      ) : (
        <p>{line}</p>
      )}
      <DataFailures />
    </section>
  )
}

/**
 * CHAR-02: the engine line above checks Path of Building against the stats saved in the code. This one is the other
 * check (Advanced → Cross-validation): the code's item, passive, quest and base lines added up against Path of
 * Building's totals. Its major differences sit here, beside the verdict, so a clean engine line is not read as
 * "everything checks out". Wording only; core decides what is major.
 */
function LineCheckNote({ analysis: a }: { analysis: Analysis }) {
  const say = useSay()
  const r = a.reconciliation
  if (a.source !== 'pob-export' || !r || r.major === 0) return null
  const majors = r.checks.filter((c) => c.severity === 'major')
  const names = majors.slice(0, 3).map((c) => driftLabel(c.stat)).join(', ')
  const more = majors.length > 3 ? ` and ${majors.length - 3} more` : ''
  const n = `${r.major} stat${r.major === 1 ? '' : 's'}`
  return (
    <p role="note" data-testid="line-check-note" className="text-xs leading-relaxed text-warn">
      <Detail
        basic={say(`${n} (${names}${more}) don’t add up from your item and tree lines, so the per-item split for ${r.major === 1 ? 'it' : 'them'} may be off. The totals themselves are Path of Building’s. The full list is under Advanced → Cross-validation.`)}
        pro={
          <>
            Two different checks. The engine line compares a recalculation with the stats saved in the code. This one adds up the code’s item,
            passive, quest and base lines and compares the sum with Path of Building’s total; {n} differ by more than 5%:{' '}
            {majors.slice(0, 3).map((c, i) => (
              <span key={c.stat}>
                {i ? '; ' : ''}
                {driftLabel(c.stat)} {c.ninja !== null ? fmt(c.ninja) : '?'} total, {c.other !== null ? fmt(c.other) : '?'} from lines
              </span>
            ))}
            {more}. Totals and grades use Path of Building’s figures; only the per-item shares of these stats are affected. Advanced → Cross-validation lists every check.
          </>
        }
      />
    </p>
  )
}
