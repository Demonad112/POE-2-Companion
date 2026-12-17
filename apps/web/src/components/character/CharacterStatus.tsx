'use client'

import { disabledChecks, type Analysis, type EngineGate } from '@poe2/core'
import { DATA_POB_VERSION, ENGINE_POB_VERSION, engineDataLine } from '@/lib/pobEngineBrowser'
import { ENGINE_ON, usePobEngineStatus } from '@/lib/usePobEngine'
import { EngineStatus } from './tabs/EngineStatus'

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
      <EngineStatus analysis={a} />
    </section>
  )
}
