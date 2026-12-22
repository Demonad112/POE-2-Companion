'use client'

import type { Analysis } from '@poe2/core'
import { ENGINE_DOWNLOAD } from '@/lib/pobEngineBrowser'
import { startPobEngine, usePobEngineStatus } from '@/lib/usePobEngine'
import { fmt } from '@/components/ui'

/** Phones: starts the calculator, naming what it costs. One tap covers every code loaded in this visit. */
export function StartEngineButton() {
  return (
    <button type="button" className="btn btn-secondary btn-sm justify-self-start" onClick={startPobEngine} data-testid="engine-start">
      Calculate every skill ({ENGINE_DOWNLOAD})
    </button>
  )
}

/**
 * One line at banner level (C3) on what Path of Building's engine is doing or added for a pasted code, or why it
 * failed. Why it did not run at all (a mismatched release, an unsupported tree) is in the disabled-checks list beside it
 * (`CharacterStatus`), so those states render nothing here.
 */
export function EngineStatus({ analysis: a }: { analysis: Analysis }) {
  const status = usePobEngineStatus()
  if (a.source !== 'pob-export' || status.status === 'off') return null
  if (status.status === 'tap') return <StartEngineButton />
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
    text = `Path of Building’s engine is unavailable (${status.message}). Only the main skill’s damage is shown.`
    warn = true
  } else if (!note) {
    return null
  } else if (note.loadError) {
    text = `Path of Building could not load this code: ${note.loadError}`
    warn = true
  } else {
    const ag = note.agreement
    const worst = ag?.mismatches[0]
    text =
      `Path of Building ${note.pobVersion ?? ''} calculated ${note.skillsAdded} more skill${note.skillsAdded === 1 ? '' : 's'} from your code.` +
      (ag && ag.checked
        ? ` Recalculating your code gave the same value for ${ag.matched} of the ${ag.checked} stats saved in it` +
          (worst ? ` (largest gap: ${worst.stat}, ${fmt(worst.code)} saved, ${fmt(worst.engine)} recalculated).` : ', so the totals shown are Path of Building’s own.')
        : '')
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
          This code is from before PoB 0.27.0, so its quest rewards were added back before calculating.
          {rewards.uncounted.length ? ` Not counted: ${rewards.uncounted.join(', ')}.` : ''}
        </p>
      ) : null}
    </>
  )
}
