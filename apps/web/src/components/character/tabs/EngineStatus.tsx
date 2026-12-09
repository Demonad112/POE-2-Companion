'use client'

import type { Analysis } from '@poe2/core'
import { usePobEngineStatus } from '@/lib/usePobEngine'
import { fmt } from '@/components/ui'

/**
 * Plain wording for a code whose passive tree is newer than the site's data. The tree names stay in the
 * sentence so the cause is checkable; the gate and the refusal themselves live in core and usePobEngine.
 */
export function unsupportedNotice(declared: string, shipped: string): string {
  const is1 = /^PassiveTree-1\./.test(declared)
  return (
    `${is1 ? 'This is a 1.0 character' : 'This character is on a newer passive tree'} (${declared}); the site’s data covers ${shipped}. ` +
    'It loaded, but the Path of Building engine was not run, so only the damage stored in your code is shown. ' +
    'Tree-based findings are left out until the data update.'
  )
}

/** One line under the damage card on what Path of Building's engine added for a pasted code, or why it did not. */
export function EngineStatus({ analysis: a }: { analysis: Analysis }) {
  const status = usePobEngineStatus()
  if (a.source !== 'pob-export' || status.status === 'off') return null
  const note = a.engine
  let text: string
  let warn = false
  if (status.status === 'loading') {
    text =
      status.where === 'server'
        ? 'Calculating every skill with Path of Building’s engine. This takes about 10 seconds.'
        : status.phase === 'calc'
          ? 'Calculating every skill with Path of Building’s engine in your browser. This takes about 20 seconds.'
          : 'Starting Path of Building’s engine in your browser (about 4 MB the first time, then cached).'
  } else if (status.status === 'unsupported') {
    text = unsupportedNotice(status.declared, status.shipped)
    warn = true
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
        ? ` It reproduces ${ag.matched} of the code’s ${ag.checked} stats` +
          (worst ? ` (largest gap: ${worst.stat}, ${fmt(worst.code)} in the code, ${fmt(worst.engine)} calculated).` : '.')
        : '')
    warn = !!ag && ag.matched < ag.checked
  }
  return (
    <p role="status" className={`mt-3 text-xs leading-relaxed ${warn ? 'text-warn' : 'text-ink-mute'}`}>
      {text}
    </p>
  )
}
