'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { Wraith } from './Wraith'
import { CAMPAIGN_STEP_TITLES } from '@/data/campaignStepTitles'
import { campaignNext } from '@/lib/campaignNext'
import { STEP_TITLES } from '@/data/stepTitles'
import { usePersistedState } from '@/hooks/usePersistedState'
import { BASE_PATH } from '@/lib/basePath'
import { hopKind, next, nodeFor, sameRoute, type Choice, type NodeContext, type NodeId } from '@/lib/companionTree'
import { CURRENT_PATCH } from '@/lib/constants'
import { isIdle, subscribeIdle } from '@/lib/idle'
import { nextStep } from '@/lib/nextStep'
import { countIn } from '@/lib/progressCount'
import { recentCharacters, recentPath } from '@/lib/recentCharacters'

/** Set once the visitor has opened the tip, so the hop stops for this session. Keep it module-private: it is the
 * companion chunk's marker in the route-weight check (CHUNK_CAPS). */
const TIP_SEEN = 'poe2-companion-tip-seen'
/** Set once the visitor has opened the stale-patch notice, so that hop stops for this session. */
const STALE_SEEN = 'poe2-companion-stale-seen'
/** Set once the first-visit tour has been opened, for good. */
export const TOURED = 'poe2-companion-toured'
/** Quick type: each letter fades in this many ms after the one before it. */
const CHAR_MS = 6
const DOZE_MS = 120_000
const WANDER_EVERY_MS = 120_000
const WANDER_MS = 5_000
const STARTLE_MS = 300

function flag(store: 'local' | 'session', key: string): boolean {
  try {
    return (store === 'local' ? window.localStorage : window.sessionStorage).getItem(key) === '1'
  } catch {
    // Storage blocked: treat as seen, so a visitor who can never save it is not toured or hopped at every visit.
    return true
  }
}

function setFlag(store: 'local' | 'session', key: string): void {
  try {
    ;(store === 'local' ? window.localStorage : window.sessionStorage).setItem(key, '1')
  } catch {
    // Best-effort.
  }
}

/**
 * The wraith: a small figure fixed under the nav (desktop) or above the tab bar
 * (phones), both top-right. Clicking it opens a square speech bubble beside it
 * with one line of the tree and its choices; `start` opens the node for the
 * current page. Non-modal: Esc, a click outside or Close shuts it and focus
 * returns to the figure. First visit: it hops and the click opens a three-line
 * tour (once, ever). After that it hops only when there is a next step and the
 * visitor has ticked a step or imported a character; the click opens
 * "Next: {step}." (once per session); when the recent character was last read on another patch it hops once per
 * session too and opens the fix node with the patch notice. On phones it slides off the edge while the page scrolls
 * down and returns on scroll up or a second after scrolling stops.
 */
export default function Companion() {
  const [node, setNode] = useState<NodeId | null>(null)
  // Read once on mount (this chunk only loads in the browser); the hop follows the checklist from there.
  const [toured, setToured] = useState(() => flag('local', TOURED))
  const [tipDone, setTipDone] = useState(() => flag('session', TIP_SEEN))
  const [talking, setTalking] = useState(false)
  const [skip, setSkip] = useState(false)
  const [startle, setStartle] = useState(false)
  const [asleep, setAsleep] = useState(false)
  const [wander, setWander] = useState(false)
  const [staleDone, setStaleDone] = useState(() => flag('session', STALE_SEEN))
  const launcher = useRef<HTMLButtonElement>(null)
  const root = useRef<HTMLElement>(null)
  const firstChoice = useRef<HTMLElement | null>(null)
  const startleTimer = useRef(0)
  const open = node !== null
  const path = usePathname() ?? '/'
  const { state } = usePersistedState()
  const checklistDone = state.checklist.completedStepIds
  const campaignDone = state.campaign?.doneStepIds ?? []
  const step = nextStep({ campaign: CAMPAIGN_STEP_TITLES, checklist: STEP_TITLES, campaignDone, checklistDone })
  const campaignNextId = campaignNext(CAMPAIGN_STEP_TITLES.map((s) => s.id), new Set(campaignDone)).nextId
  const campaignStep = CAMPAIGN_STEP_TITLES.find((s) => s.id === campaignNextId) ?? null
  // Ticks on retired ids don't count as progress.
  const completed =
    countIn(CAMPAIGN_STEP_TITLES.map((s) => s.id), campaignDone) + countIn(STEP_TITLES.map((s) => s.id), checklistDone)
  const recent = recentCharacters.get()[0]

  // The latest snapshot of the recent character (snapshots are oldest first) and whether it is from another patch.
  const snap = recent ? [...state.character.snapshots].reverse().find((s) => s.key === recent.key) : undefined
  const was = snap?.gameVersion
  const stale = Boolean(recent && was && was !== CURRENT_PATCH)
  const kind = hopKind({
    hasNextStep: step !== null,
    completed,
    hasRecent: Boolean(recent),
    tipSeen: tipDone,
    stalePatch: stale,
    staleSeen: staleDone,
  })
  const hop = !toured || kind !== null

  /** Open a node: the line types out again, with the squint. */
  const show = (id: NodeId) => {
    setSkip(false)
    setTalking(true)
    setNode(id)
  }

  const close = useCallback((refocus = true) => {
    setNode(null)
    if (refocus) launcher.current?.focus()
  }, [])

  // Esc and a click outside close the bubble.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open, close])

  let ctx: NodeContext = { path, step, campaignStep }
  if (recent) {
    ctx = {
      ...ctx,
      recent: {
        name: recent.name,
        href: recentPath(recent),
        topFix: recent.topFix ?? null,
        stalePatch: stale && was ? { was, now: CURRENT_PATCH } : null,
      },
    }
  }
  const current = node ? nodeFor(node, ctx) : null

  // Squint while the line types out; focus the first choice once it is there.
  useEffect(() => {
    if (!current) return
    firstChoice.current?.focus()
    const t = window.setTimeout(() => setTalking(false), current.text.length * CHAR_MS + 180)
    return () => window.clearTimeout(t)
    // Only a new node restarts the line.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node])

  // Dozes after two quiet minutes (the shared idle signal, lib/idle) with the bubble shut; any input wakes it.
  useEffect(() => subscribeIdle(DOZE_MS, setAsleep), [])

  // Leaves the screen edge and arcs back, at most every two minutes, never
  // while open, hopping or asleep (CSS drops it under reduced motion).
  useEffect(() => {
    if (open || hop || asleep) return
    let done = 0
    const id = window.setInterval(() => {
      if (document.hidden || isIdle(10_000)) return
      setWander(true)
      done = window.setTimeout(() => setWander(false), WANDER_MS)
    }, WANDER_EVERY_MS)
    return () => {
      window.clearInterval(id)
      window.clearTimeout(done)
      setWander(false)
    }
  }, [open, hop, asleep])

  useEffect(() => () => window.clearTimeout(startleTimer.current), [])

  const hopping = hop && !open

  // Sit under the nav, which the launch strip and patch banner push down (one or two lines each, or gone once
  // dismissed or past). `--banner-h` is everything in the header above the nav.
  useEffect(() => {
    const header = document.querySelector<HTMLElement>('.site-header')
    const nav = header?.querySelector<HTMLElement>('.topnav')
    const el = root.current
    if (!header || !nav || !el || typeof ResizeObserver !== 'function') return
    const ro = new ResizeObserver(() => el.style.setProperty('--banner-h', `${Math.max(0, header.offsetHeight - nav.offsetHeight)}px`))
    ro.observe(header)
    return () => ro.disconnect()
  }, [])

  function onLauncher() {
    setStartle(true)
    window.clearTimeout(startleTimer.current)
    startleTimer.current = window.setTimeout(() => setStartle(false), STARTLE_MS)
    if (open) return close()
    if (!toured) {
      setToured(true)
      setFlag('local', TOURED)
      return show('tour1')
    }
    if (kind === 'stale') {
      setStaleDone(true)
      setFlag('session', STALE_SEEN)
      return show('fix')
    }
    if (kind === 'tip') {
      setTipDone(true)
      setFlag('session', TIP_SEEN)
      return show('tip')
    }
    show('start')
  }

  function pick(choice: Choice, e?: MouseEvent) {
    const to = next(choice)
    if ('node' in to) return show(to.node)
    close(false)
    const here = window.location
    const how = sameRoute(to.href, { pathname: here.pathname.slice(BASE_PATH.length) || '/', search: here.search, hash: here.hash })
    if (how === 'link') return
    // Same page: <Link> would change the URL and nothing else (see sameRoute).
    e?.preventDefault()
    const u = new URL(to.href, here.origin)
    // assign() of a same-document hash URL fires `hashchange` (the character tabs listen for it) without a load.
    if (how === 'hash') window.location.assign(u.hash)
    // A full load on purpose: router.push to the same path keeps the page mounted, so its `?import=` effect never runs.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    else if (how === 'load') window.location.assign(`${BASE_PATH}${to.href}`)
  }

  const pose = [
    hopping ? 'is-hop' : '',
    talking && !skip ? 'is-talking' : '',
    startle ? 'is-startle' : '',
    asleep && !open ? 'is-asleep' : '',
    wander ? 'is-wander' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <aside ref={root} aria-label="Companion guide" className="wraith">
      {current && (
        <div id="wraith-bubble" role="dialog" aria-modal="false" aria-labelledby="wraith-line" className="wraith-bubble">
          <div className="wraith-say">
          <p className="wraith-line" aria-live="polite">
            <span id="wraith-line" className="sr-only">
              {current.text}
            </span>
            <span key={node} aria-hidden="true" className={skip ? 'wraith-type is-skip' : 'wraith-type'}>
              {[...current.text].map((ch, i) => (
                <span key={i} style={{ animationDelay: `${i * CHAR_MS}ms` }}>
                  {ch}
                </span>
              ))}
            </span>
          </p>
          {/* Over the line while it types: a click shows all of it. */}
          {talking && !skip ? (
            <button
              type="button"
              className="wraith-skip"
              aria-label="Show the whole line"
              onClick={() => {
                setSkip(true)
                firstChoice.current?.focus()
              }}
            />
          ) : null}
          </div>
          <ul className="wraith-choices">
            {current.choices.map((c, i) => {
              const ref = i === 0 ? (el: HTMLElement | null) => void (firstChoice.current = el) : undefined
              return (
                <li key={c.label}>
                  {c.href ? (
                    <Link ref={ref} href={c.href} className="wraith-choice" onClick={(e) => pick(c, e)}>
                      {c.label}
                    </Link>
                  ) : (
                    <button ref={ref} type="button" className="wraith-choice" onClick={() => pick(c)}>
                      {c.label}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
          <button type="button" className="wraith-close" onClick={() => close()}>
            Close
          </button>
        </div>
      )}
      <button
        ref={launcher}
        type="button"
        className={`wraith-launcher ${pose}`}
        aria-label={!toured ? 'Companion guide: take the tour' : kind ? 'Companion guide: you have a tip' : 'Companion guide'}
        aria-expanded={open}
        aria-controls={open ? 'wraith-bubble' : undefined}
        onClick={onLauncher}
      >
        <span className="wraith-float">
          <Wraith className="wraith-art" />
        </span>
      </button>
    </aside>
  )
}
