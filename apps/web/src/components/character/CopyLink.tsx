'use client'

import { useRef, useState } from 'react'
import type { OutlineBox, OutlineConfigMode, OutlineNinjaFill, SharePreview } from '@poe2/core'
import { characterShareLink, createShortLink, sharedStatus, SHARE_API_BASE } from '@/lib/pobLink'
import { Button } from '@/components/shared/controls'

/** How long the share sheet waits for a short link before using the long one (it needs the tap's user activation). */
const SHARE_SHEET_WAIT_MS = 1500

const withTimeout = <T,>(p: Promise<T>, ms: number, fallback: T) =>
  Promise.race([p, new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms))])

/**
 * Shares a link that opens this character again: the share sheet on phones, the clipboard elsewhere. Any code (pasted or
 * carried by a poe.ninja hand-off) gives `#pob=<code>`, plus the box's toggle and poe.ninja's extra rows
 * (`characterShareLink`, lib/pobLink.ts).
 *
 * When the build turns short links on (`NEXT_PUBLIC_SHARE_API_BASE`), "Copy link" gives `/character/<id>` instead, and
 * "Copy long link" still gives the `#pob=` one. Any failure of the short-link API falls back to the long link, so the
 * button never fails because a server did.
 */
export function CopyLink({
  url,
  code,
  box,
  config,
  ninja,
  name,
  preview,
}: {
  url: string | null
  code?: string | null
  /** The box the code was pasted into and its config toggle; the link carries them so it re-opens the same way. */
  box?: OutlineBox | undefined
  config?: OutlineConfigMode | undefined
  ninja?: OutlineNinjaFill | undefined
  name: string
  /** Class, ascendancy, level and main skill, stored with a short link for its Discord/Reddit card. Never the name. */
  preview?: SharePreview | undefined
}) {
  const [status, setStatus] = useState<string | null>(null)
  // One short link per build: repeat taps reuse it instead of storing it again.
  const short = useRef<{ key: string; link: Promise<string | null> } | null>(null)
  const shortOn = Boolean(SHARE_API_BASE && code)

  const shortLink = (): Promise<string | null> | null => {
    if (!shortOn || !code) return null
    const key = JSON.stringify([code, box ?? null, config ?? null, ninja ?? null, preview ?? null])
    if (short.current?.key !== key) {
      const link = createShortLink(window.location.href, { code, box, config, ninja, preview })
      short.current = { key, link }
      // A failure is not cached: the next tap tries again.
      void link.then((l) => {
        if (!l && short.current?.link === link) short.current = null
      })
    }
    return short.current.link
  }

  const done = (msg: string | null, ms = 2500) => {
    setStatus(msg)
    window.setTimeout(() => setStatus(null), ms)
  }

  const share = async (longOnly = false) => {
    const long = characterShareLink(window.location.href, { url, code, box, config, ninja })
    if (!long) return
    const pending = longOnly ? null : shortLink()
    let fellBack = false
    const orLong = (l: string | null) => {
      fellBack = !l
      return l ?? long
    }
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        const link = pending ? orLong(await withTimeout(pending, SHARE_SHEET_WAIT_MS, null)) : long
        await navigator.share({ title: `${name} — PoE2 Endgame Companion`, url: link })
        // The share sheet is its own confirmation; only the fallback needs saying.
        if (fellBack) done(sharedStatus({ fellBack, shared: true }), 6000)
        return
      }
      if (pending && typeof ClipboardItem === 'function' && navigator.clipboard?.write) {
        // A promised clipboard item keeps the tap's user activation across the request (Safari drops it after an await).
        const text = pending.then(orLong)
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then((t) => new Blob([t], { type: 'text/plain' })) })])
        } catch (err) {
          if ((err as Error).name === 'AbortError') throw err
          await navigator.clipboard.writeText(await text)
        }
      } else {
        await navigator.clipboard.writeText(pending ? orLong(await pending) : long)
      }
      done(sharedStatus({ fellBack, shared: false }), fellBack ? 6000 : 2500)
    } catch (err) {
      // Closing the share sheet is not a failure worth reporting.
      if ((err as Error).name !== 'AbortError') done('Could not copy — use the address bar')
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button size="sm" onClick={() => void share()}>
        Copy link
      </Button>
      {shortOn && (
        <Button size="sm" variant="ghost" onClick={() => void share(true)}>
          Copy long link
        </Button>
      )}
      <span role="status" aria-live="polite" className="text-[length:var(--fs-11)] text-ink-mute">
        {status}
      </span>
    </div>
  )
}
