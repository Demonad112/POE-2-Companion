'use client'

import { disabledChecks, driftLabel, type Analysis, type EngineGate } from '@poe2/core'
import { DATA_POB_VERSION, ENGINE_POB_VERSION, engineDataLine } from '@/lib/pobEngineBrowser'
import { ENGINE_ON, usePobEngineStatus } from '@/lib/usePobEngine'
import { EngineStatus } from './tabs/EngineStatus'
import { Detail } from '@/components/shared/Detail'
import { DataFailures } from '@/components/shared/DataFailures'
import { fmt } from '@/components/ui'

/**
 * Web audit C2/C3, under the character banner: which engine and data the result was read with, everything switched
 * off for this character and why (one list from core's `disabledChecks`: a newer league line, a tree the data does
 * not cover, the engine not running a pasted code), and the engine's own progress line. One quiet row when nothing
 * is off; the reasons open from it.
 */
export function CharacterStatus({ analysis: a }: { analysis: Analysis }) {
  const status = usePobEngineStatus()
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
    <span data-testid="engine-line" className="font-mono">
      {engineDataLine({ on: ENGINE_ON })}
    </span>
  )
  const off = [...new Set(groups.flatMap((g) => g.checks))]
  return (
    <section aria-label="What this check covers" data-testid="character-status" className="char-status">
      {groups.length ? (
        <details data-testid="disabled-checks">
          <summary>
            {line}
            <span className="cs-off"> · Not checked: {off.join(', ')}</span>
          </summary>
          <ul>
            {groups.map((g) => (
              <li key={g.key} data-group={g.key}>
                <strong>{g.checks.join(', ')}:</strong> {g.reason}
              </li>
            ))}
          </ul>
        </details>
      ) : (
        <p>{line}</p>
      )}
      <DataFailures />
      <EngineStatus analysis={a} />
      <LineCheckNote analysis={a} />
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
  const r = a.reconciliation
  if (a.source !== 'pob-export' || !r || r.major === 0) return null
  const majors = r.checks.filter((c) => c.severity === 'major')
  const names = majors.slice(0, 3).map((c) => driftLabel(c.stat)).join(', ')
  const more = majors.length > 3 ? ` and ${majors.length - 3} more` : ''
  const n = `${r.major} stat${r.major === 1 ? '' : 's'}`
  return (
    <p role="note" data-testid="line-check-note" className="text-xs leading-relaxed text-warn">
      <Detail
        basic={`${n} (${names}${more}) don’t add up from your item and tree lines, so the per-item split for ${r.major === 1 ? 'it' : 'them'} may be off. The totals themselves are Path of Building’s. The full list is under Advanced → Cross-validation.`}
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
