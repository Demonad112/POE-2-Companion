'use client'

import { useState } from 'react'
import type { Analysis } from '@poe2/core'

/** Local flag only (no accounts, no email): shown again as "ready" once the data bump lands. */
const REMIND_KEY = 'poe2-companion:remind-1-0'

function readFlag(): boolean {
  try {
    return window.localStorage.getItem(REMIND_KEY) === '1'
  } catch {
    return false
  }
}

const list = (xs: string[]) => xs.join(', ')

/** Plain "This is a 1.0 character" card. What works comes from core's `capabilities`; this only renders it. */
export function OneZeroNotice({ analysis: a }: { analysis: Analysis }) {
  const [remind, setRemind] = useState(readFlag)
  const caps = a.capabilities
  if (!caps.newerLine || !a.newerLine) return null
  const toggle = () => {
    const next = !remind
    try {
      if (next) window.localStorage.setItem(REMIND_KEY, '1')
      else window.localStorage.removeItem(REMIND_KEY)
    } catch {
      /* storage unavailable: the flag just does not persist */
    }
    setRemind(next)
  }
  return (
    <section
      aria-label="This is a 1.0 character"
      data-testid="one-zero-notice"
      className="mb-4 border border-sky-400 p-4 text-sm leading-relaxed"
    >
      <p className="font-mono text-xs uppercase tracking-wide text-sky-400">This is a {a.newerLine.character} character</p>
      <p className="mt-2">
        Our game data is still from {a.newerLine.data}. Until Path of Building updates for {a.newerLine.character} we can’t fully check this build.
      </p>
      {caps.works.length ? <p className="mt-2 text-good">Still works: {list(caps.works)}.</p> : <p className="mt-2 text-ink-mute">Nothing is confirmed for 1.0 yet, so none of the checks below are trusted.</p>}
      {caps.notYet.length ? <p className="mt-2 text-warn">Not yet: {list(caps.notYet)}.</p> : null}
      <button type="button" onClick={toggle} aria-pressed={remind} className="mt-3 font-mono text-xs uppercase underline">
        {remind ? 'We’ll show you when it’s ready (on this device)' : 'Tell me when it’s ready →'}
      </button>
    </section>
  )
}
