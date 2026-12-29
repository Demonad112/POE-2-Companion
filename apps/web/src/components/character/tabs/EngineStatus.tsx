'use client'

import type { Analysis } from '@poe2/core'
import { useSay } from '@/lib/characterSlot'
import { ENGINE_DOWNLOAD } from '@/lib/pobEngineBrowser'
import { startPobEngine, usePobEngineStatus, type PobEngineStatus } from '@/lib/usePobEngine'

/** True until the engine's figures are on the page: it is running, or it has answered and the analysis hasn't used it yet. */
export const isCalculating = (a: Pick<Analysis, 'source' | 'engine'>, status: PobEngineStatus): boolean =>
  a.source === 'pob-export' && (status.status === 'loading' || (status.status === 'ready' && a.engine === null))

/** Phones: starts the calculator, naming what it costs. One tap covers every code loaded in this visit. */
export function StartEngineButton() {
  return (
    <button type="button" className="btn btn-secondary btn-sm justify-self-start" onClick={startPobEngine} data-testid="engine-start">
      Calculate every skill ({ENGINE_DOWNLOAD})
    </button>
  )
}

/** The Damage tab's way to start the calculator on a phone; nothing once it has started or for a non-PoB code. */
export function EngineStart({ analysis: a }: { analysis: Analysis }) {
  const status = usePobEngineStatus()
  return a.source === 'pob-export' && status.status === 'tap' ? <StartEngineButton /> : null
}

/**
 * One line inside the banner notice (C3) on what Path of Building's engine is doing or added for a pasted code, or why it
 * failed. Why it did not run at all (a mismatched release, an unsupported tree) is in the disabled-checks list beside it
 * (`CharacterStatus`), so those states render nothing here.
 */
export function EngineStatus({ analysis: a }: { analysis: Analysis }) {
  const say = useSay()
  const status = usePobEngineStatus()
  if (a.source !== 'pob-export' || status.status === 'off') return null
  // Phones: the button that starts the calculator sits on the Damage tab (`EngineStart`).
  if (status.status === 'tap') return null
  const note = a.engine
  let text: string
  let warn = false
  if (status.status === 'loading') {
    text =
      status.where === 'server'
        ? 'Calculating every skill with Path of Building’s engine. This takes about 10 seconds.'
        : status.phase === 'calc'
          ? 'Calculating every skill with Path of Building’s engine in your browser. This takes about 20 seconds.'
          : `Starting Path of Building’s engine in your browser (${ENGINE_DOWNLOAD} the first time, then cached).`
  } else if (status.status === 'unsupported' || status.status === 'mismatch' || status.status === 'unclear') {
    return null
  } else if (status.status === 'error') {
    text = say('The full calculator couldn’t load, so the figures shown come from your code and this site’s own estimates. Reload the page to try again.')
    warn = true
  } else if (!note) {
    return null
  } else if (note.loadError) {
    text = say('The full calculator couldn’t read your code, so the figures shown come from the code and this site’s own estimates.')
    warn = true
  } else {
    const ag = note.agreement
    text = say(
      `Path of Building ${note.pobVersion ?? ''} calculated ${note.skillsAdded} more skill${note.skillsAdded === 1 ? '' : 's'} from your code.` +
      (ag && ag.checked
        ? ` Recalculating your code gave the same value for ${ag.matched} of the ${ag.checked} stats saved in it` +
          (ag.matched < ag.checked ? '. Advanced lists the biggest differences.' : ', so the totals shown are Path of Building’s own.')
        : ''),
    )
    warn = !!ag && ag.matched < ag.checked
  }
  const rewards = status.status === 'ready' ? status.questRewards : undefined
  return (
    <>
      <p role="status" data-testid="engine-status" className={`text-xs leading-relaxed ${warn ? 'text-warn' : 'text-ink-mute'}`}>
        {text}
      </p>
      {rewards ? (
        <p data-testid="quest-rewards-added" className="text-xs leading-relaxed text-ink-mute">
          Older code: quest rewards added back.
          {rewards.uncounted.length ? ` Not counted: ${rewards.uncounted.join(', ')}.` : ''}
        </p>
      ) : null}
    </>
  )
}
