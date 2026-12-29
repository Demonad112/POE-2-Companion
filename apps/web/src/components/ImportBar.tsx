'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { NinjaClient, NinjaError, looksLikePobCode, parseBuildSiteLink, parseProfileUrl, pobSiteLink, type BuildSiteLink, type OutlineBox, type OutlineConfigMode, type OutlineNinjaFill } from '@poe2/core'
import { NINJA_IMPORT_BLOCKED, PROXY_BASE, PROXY_ENABLED } from '@/lib/proxy'
import { useLocalStore } from '@/lib/localStore'
import { fetchExampleCode } from '@/lib/exampleCharacter'
import { COPY_FULL_CODE, CUT_OFF_CODE, isDecodeError } from '@/lib/pasteText'
import { recentCharacters, type RecentCharacter } from '@/lib/recentCharacters'
import { isOffline } from '@/lib/online'
import { Button, Input, Segmented, Textarea, tabPanelProps } from './shared/controls'

const EXAMPLE = 'https://poe.ninja/poe2/profile/Demonad112-2589/forbiddenrites/character/Yykiuy'
const CONFIG_OPTIONS = [
  { value: 'ninja', label: 'poe.ninja config' },
  { value: 'own', label: 'My own config' },
  { value: 'none', label: 'No config' },
] as const

const NINJA_BUILDS_URL = 'https://poe.ninja/poe2/builds'
const CONFIG_KEY = 'poe2.import.configMode'

/** The paste box's config toggle is remembered between visits; storage can be blocked, so every access is guarded. */
function savedConfigMode(): OutlineConfigMode {
  try {
    const v = window.localStorage.getItem(CONFIG_KEY)
    return v === 'own' || v === 'none' ? v : 'ninja'
  } catch {
    return 'ninja'
  }
}

const IMPORT_METHODS = [
  { value: 'url', label: 'poe.ninja URL' },
  { value: 'paste', label: 'Paste data' },
] as const

/**
 * F10: the URL tab only says "poe.ninja blocks URL imports" while NINJA_IMPORT_BLOCKED holds, so it is hidden and the
 * bar shows Paste alone. The tab's code stays and comes back by itself when that flag flips (lib/proxy).
 */
export const URL_TAB_SHOWN = !NINJA_IMPORT_BLOCKED

/**
 * F12: one paste box. The config toggle decides which box the outline treats the code as: poe.ninja's config is the
 * poe.ninja code path (`box: 'ninja'`), own or no config is the PoB2 path (`box: 'pob'`) with that toggle.
 */
export function pasteBox(config: OutlineConfigMode): { box: OutlineBox; config?: OutlineConfigMode } {
  return config === 'ninja' ? { box: 'ninja' } : { box: 'pob', config }
}

export type ImportResult =
  /** `url` is set when it came from a poe.ninja profile URL, so it can be re-imported. */
  | { ok: true; kind: 'ninja'; data: unknown; url?: string }
  /**
   * A Path of Building export code. Fewer stats, all of them real. `name` is the optional character name typed with it:
   * named, the code is saved to history and recents like an imported character.
   */
  | { ok: true; kind: 'pob'; code: string; name?: string; box?: OutlineBox; config?: OutlineConfigMode; ninja?: OutlineNinjaFill }
  | { ok: false; error: string; canPaste: boolean; cancelled?: boolean }

/** Shown while the proxy reports poe.ninja as busy (429/503): `seconds` left before retry `step` of `of`. */
type BusyInfo = { seconds: number; step: number; of: number }

/** Waits between retries when the proxy sends no `Retry-After`. Three steps, then the error shows. */
/** A build-site link (pobb.in, poe.ninja…) can't be fetched from a static site; say what to paste instead. Null for a code. */
export function siteLinkError(text: string): string | null {
  const site = pobSiteLink(text)
  if (site) return `Open the ${site} link, copy its PoB code, and paste the code here. Links can't be opened from this site.`
  return ninjaPageLink(text)
    ? 'That’s a poe.ninja page link, not a code. Open it, copy the Path of Building code, and paste that here.'
    : null
}

/** A poe.ninja page address (a character or profile page) as an https link, or null. */
export function ninjaPageLink(text: string): string | null {
  const m = text.trim().match(/^(?:https?:\/\/)?(?:www\.)?(poe\.ninja\/[^\s"'<>]+)$/i)
  return m ? `https://${m[1]}` : null
}

export const BAD_PASTE = `That isn’t a Path of Building code or a supported link. ${COPY_FULL_CODE}`

/** Why a paste the box accepted could not be analysed. A cut-off code still looks like one, so it fails only here. */
export function analyseError(err: Error): string {
  return isDecodeError(err) ? CUT_OFF_CODE : `Could not analyse that data: ${err.message}`
}

export const BACKOFF_SECONDS = [3, 6, 12] as const
/** Wait before the single retry after a request that got no response. */
const NETWORK_RETRY_S = 2
const MAX_RETRY_AFTER_S = 30

const SITE_LABEL: Record<BuildSiteLink['site'], string> = {
  pobbin: 'pobb.in',
  maxroll: 'Maxroll',
  poeninja: 'poe.ninja',
  poe2db: 'poe2db.tw',
  pastebin: 'Pastebin',
  rentry: 'Rentry',
}

/** The link in `text` when the proxy can read it. poe.ninja's own pob links are challenged, so they stay a "copy the code" case. */
export function fetchableSiteLink(text: string): BuildSiteLink | null {
  const link = parseBuildSiteLink(text)
  return link && link.site !== 'poeninja' ? link : null
}

export type CodeResult = { ok: true; code: string } | { ok: false; error: string; cancelled?: boolean }

/** The PoB code behind a build-site link, through the proxy (these hosts send no CORS headers). Busy answers back off like a profile import. Never throws. */
export async function fetchSiteCode(
  link: BuildSiteLink,
  opts: { onBusy?: (info: BusyInfo | null) => void; signal?: AbortSignal } = {},
): Promise<CodeResult> {
  const label = SITE_LABEL[link.site]
  const copy = `Open the ${label} link, copy its PoB code, and paste the code here.`
  if (isOffline()) return { ok: false, error: `You're offline. ${copy}` }
  if (!PROXY_ENABLED) return { ok: false, error: `${label} links can't be opened from here yet. ${copy}` }
  const url = `${PROXY_BASE}/api/pob-link?site=${link.site}&id=${encodeURIComponent(link.id)}`
  for (let attempt = 0; ; attempt++) {
    let res: Response
    try {
      res = await fetch(url, { signal: opts.signal })
    } catch {
      return opts.signal?.aborted ? { ok: false, error: 'Import cancelled.', cancelled: true } : { ok: false, error: `Could not reach ${label}. ${copy}` }
    }
    const body = (await res.json().catch(() => ({}))) as { code?: unknown; error?: unknown }
    if (res.ok) {
      opts.onBusy?.(null)
      return typeof body.code === 'string' && looksLikePobCode(body.code) ? { ok: true, code: body.code } : { ok: false, error: `${label} sent no PoB code. ${copy}` }
    }
    if (res.status !== 429 && res.status !== 503) {
      return { ok: false, error: typeof body.error === 'string' && body.error ? body.error : `${label} answered ${res.status}. ${copy}` }
    }
    if (attempt >= BACKOFF_SECONDS.length) return { ok: false, error: `${label} is still busy. Try again in a minute. ${copy}` }
    const header = Number(res.headers.get('retry-after'))
    const seconds = Math.min(MAX_RETRY_AFTER_S, Math.ceil(header > 0 ? header : BACKOFF_SECONDS[attempt]!))
    const step = attempt + 1
    if (!(await waitSeconds(seconds, opts.signal, (left) => opts.onBusy?.({ seconds: left, step, of: BACKOFF_SECONDS.length })))) {
      return { ok: false, error: 'Import cancelled.', cancelled: true }
    }
  }
}

/** A poe.ninja PoE2 profile URL in free text (a share sheet's `text` is often "Check this out https://…"). */
export function findProfileUrl(text: string | null | undefined): string | null {
  const m = text?.match(/https?:\/\/(?:www\.)?poe\.ninja\/poe2\/profile\/[^\s"'<>]+/i)
  if (!m) return null
  const url = m[0].replace(/[).,;!?]+$/, '')
  return parseProfileUrl(url) ? url : null
}

/** A build-site link (pobb.in, Maxroll…) in free text that the proxy can read. */
export function findSiteLink(text: string | null | undefined): string | null {
  return text?.match(/(?:https?:\/\/)?[\w.-]+\/[^\s"'<>)]+/g)?.find((w) => fetchableSiteLink(w)) ?? null
}

/** The profile URL or build-site link a PWA share (`?url=` / `?text=`) carries, or null. */
export function sharedProfileUrl(search: string): string | null {
  const q = new URLSearchParams(search)
  return findProfileUrl(q.get('url')) ?? findProfileUrl(q.get('text')) ?? findSiteLink(q.get('url')) ?? findSiteLink(q.get('text'))
}

function waitSeconds(seconds: number, signal: AbortSignal | undefined, tick: (left: number) => void): Promise<boolean> {
  return new Promise((resolve) => {
    let left = seconds
    tick(left)
    const done = (ok: boolean) => {
      clearInterval(timer)
      signal?.removeEventListener('abort', onAbort)
      resolve(ok)
    }
    const onAbort = () => done(false)
    const timer = setInterval(() => {
      left -= 1
      if (left <= 0) done(true)
      else tick(left)
    }, 1000)
    if (signal?.aborted) done(false)
    else signal?.addEventListener('abort', onAbort)
  })
}

/** Why `target` can't be imported, or null when it looks like a full profile URL. */
function checkProfileUrl(target: string): string | null {
  const ref = parseProfileUrl(target)
  if (!ref) return 'That does not look like a poe.ninja PoE2 character URL. Expected something like the example below.'
  if (!ref.leagueSlug) return 'That URL has no league in it. Use the full profile URL, which includes the league.'
  return null
}

/**
 * Fetch a character by its poe.ninja profile URL. Shared by the import bar and
 * the character page's `?import=` handling, which lives on the page: the page
 * owns `busy` and the box's open state, and reads the parameter once per visit.
 */
export async function importProfile(
  target: string,
  opts: { onBusy?: (info: BusyInfo | null) => void; signal?: AbortSignal } = {},
): Promise<ImportResult> {
  const ref = parseProfileUrl(target)
  if (!ref?.leagueSlug) return { ok: false, error: checkProfileUrl(target) ?? 'Invalid URL.', canPaste: false }
  if (isOffline()) {
    return {
      ok: false,
      error:
        "You're offline, so poe.ninja import won't work. Pasting character JSON or a Path of Building code still does.",
      canPaste: true,
    }
  }
  // No proxy configured (lib/proxy): poe.ninja can't be read from the browser, so skip the doomed request.
  if (!PROXY_ENABLED) {
    return {
      ok: false,
      error: "poe.ninja import isn't available right now. Copy the PoB code from the character's poe.ninja page and paste it instead.",
      canPaste: true,
    }
  }
  // The client's own retry is off: the proxy answers 429/503 when poe.ninja is busy, and the bar shows that wait
  // (with a Cancel) instead of sitting silent.
  let busy: { retryAfter: number | null } | null = null
  const client = new NinjaClient({
    fetch: async (i, init) => {
      const res = await fetch(i, init)
      const header = Number(res.headers.get('retry-after'))
      busy =
        res.status === 429 || res.status === 503
          ? { retryAfter: Number.isFinite(header) && header > 0 ? header : null }
          : null
      return res
    },
    proxyBaseUrl: PROXY_BASE,
    retries: 0,
  })
  try {
    let data: unknown
    let networkRetried = false
    for (let attempt = 0; ; attempt++) {
      busy = null
      try {
        data = await client.fetchCharacter(ref.account, ref.leagueSlug, ref.character)
        break
      } catch (err) {
        // A phone switching between Wi-Fi and mobile data drops the request with no response at all. One quiet retry
        // covers that blip; a blocked or dead host still fails the second time and shows the message.
        if (err instanceof NinjaError && err.reason === 'network' && !networkRetried) {
          networkRetried = true
          if (!(await waitSeconds(NETWORK_RETRY_S, opts.signal, () => {}))) {
            return { ok: false, error: 'Import cancelled.', canPaste: true, cancelled: true }
          }
          attempt--
          continue
        }
        const hint = busy as { retryAfter: number | null } | null
        if (!hint || attempt >= BACKOFF_SECONDS.length) throw err
        const seconds = Math.min(MAX_RETRY_AFTER_S, Math.ceil(hint.retryAfter ?? BACKOFF_SECONDS[attempt]))
        const step = attempt + 1
        const resumed = await waitSeconds(seconds, opts.signal, (left) =>
          opts.onBusy?.({ seconds: left, step, of: BACKOFF_SECONDS.length }),
        )
        if (!resumed) return { ok: false, error: 'Import cancelled.', canPaste: true, cancelled: true }
      }
    }
    opts.onBusy?.(null)
    // Put the profile in the address bar, so a reload or a shared link
    // re-imports the same character instead of landing on an empty page.
    try {
      const next = new URL(window.location.href)
      next.searchParams.set('import', target)
      window.history.replaceState(window.history.state, '', next)
    } catch {
      // Cosmetic only.
    }
    return { ok: true, kind: 'ninja', data, url: target }
  } catch (err) {
    opts.onBusy?.(null)
    // `busy` is set by the last response's status (429/503), so this holds whatever text the proxy sent with it.
    const stillBusy = (busy as { retryAfter: number | null } | null) !== null
    const message =
      err instanceof NinjaError && stillBusy
        ? 'poe.ninja is still busy after three retries. Try again in a minute, or paste the character data instead.'
        : err instanceof NinjaError
          ? err.message
          : `Import failed: ${(err as Error).message ?? 'unknown error'}`
    return { ok: false, error: message, canPaste: true }
  }
}

/** The recents a tab offers: re-importable URLs on the URL tab, saved PoB codes on the paste tab. */
function recentsFor(recents: RecentCharacter[], mode: 'url' | 'paste'): RecentCharacter[] {
  return recents.filter((r) => (mode === 'paste' ? Boolean(r.code) : Boolean(r.url) && !r.code))
}

export function ImportBar({
  onResult,
  busy,
  setBusy,
  error: pageError = null,
}: {
  onResult: (r: ImportResult) => void
  busy: boolean
  setBusy: (b: boolean) => void
  /** An error the page hit after the bar handed the import over (a code that won't analyse, a dead share link). It
   *  shows under the bar's own button, where the eye already is, instead of below the whole box. */
  error?: string | null
}) {
  const [mode, setMode] = useState<'url' | 'paste'>(NINJA_IMPORT_BLOCKED ? 'paste' : 'url')
  const [url, setUrl] = useState('')
  const [paste, setPaste] = useState('')
  const [configMode, setConfigMode] = useState<OutlineConfigMode>('ninja')
  useEffect(() => {
    // Read after mount: the first render matches the server's.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConfigMode(savedConfigMode())
  }, [])
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  // A failed URL import that a pasted code can stand in for (blocked, busy, offline): offer the paste box in one click.
  const [canPaste, setCanPaste] = useState(false)
  const recents = useLocalStore(recentCharacters)
  const [busyInfo, setBusyInfo] = useState<BusyInfo | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  // The field the user last typed in; focus returns to it when its error shows.
  const lastFieldRef = useRef<HTMLElement | null>(null)
  const [fetching, setFetching] = useState<string | null>(null)

  useEffect(() => {
    if (error) lastFieldRef.current?.focus()
  }, [error])
  // The bar's own error wins: it is about what was typed just now.
  const shownError = error ?? pageError
  // Only when the bar's own error is about the pasted link, so an edited box or a page error gets no stale link.
  const errorPage = mode === 'paste' && error && error === siteLinkError(paste) ? ninjaPageLink(paste) : null
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // A page-side failure: back to the field that was used, or the first one, so a fix is one keystroke away.
    if (pageError) (lastFieldRef.current ?? rootRef.current?.querySelector<HTMLElement>('textarea, input[type="url"]'))?.focus()
  }, [pageError])

  async function importUrl(e: React.FormEvent) {
    e.preventDefault()
    await runImport(url)
  }

  async function runImport(target: string) {
    setError(null)
    setCanPaste(false)
    setMode('url')
    setUrl(target)
    const invalid = checkProfileUrl(target)
    if (invalid) {
      setError(invalid)
      return
    }
    setBusy(true)
    // importProfile never throws. On success the page owns `busy` until the analysis lands; clearing it here as well
    // dropped the skeleton for the whole analysis.
    const controller = new AbortController()
    abortRef.current = controller
    const result = await importProfile(target, { onBusy: setBusyInfo, signal: controller.signal })
    abortRef.current = null
    setBusyInfo(null)
    if (!result.ok && result.cancelled) {
      setBusy(false)
      return
    }
    if (!result.ok) {
      setError(result.error)
      setCanPaste(result.canPaste)
      setBusy(false)
    }
    onResult(result)
  }

  /** iOS has no share target, so a tap reads the clipboard (permission prompt included) and fills the box. */
  async function pasteUrl() {
    setError(null)
    try {
      const found = findProfileUrl(await navigator.clipboard.readText())
      if (found) setUrl(found)
      else setError('The clipboard has no poe.ninja PoE2 profile URL. Copy it from the character page and tap Paste again.')
    } catch {
      setError('Could not read the clipboard. Long-press the box and paste the URL instead.')
    }
  }

  /** Resolves a build-site link to its code, showing the wait; the caller continues as for a pasted code. */
  async function resolveLink(link: BuildSiteLink): Promise<string | null> {
    const controller = new AbortController()
    abortRef.current = controller
    setFetching(SITE_LABEL[link.site])
    setBusy(true)
    const out = await fetchSiteCode(link, { onBusy: setBusyInfo, signal: controller.signal })
    abortRef.current = null
    setFetching(null)
    setBusyInfo(null)
    setBusy(false)
    if (out.ok) return out.code
    if (!out.cancelled) setError(out.error)
    return null
  }

  async function submitPasteText(rawText: string) {
    setError(null)
    const text = rawText.trim()
    if (!text) {
      setError("Paste the PoB code from poe.ninja's character page, or a Path of Building export code.")
      return
    }
    const link = fetchableSiteLink(text)
    if (link) {
      const code = await resolveLink(link)
      if (code) {
        const named = name.trim()
        onResult({ ok: true, kind: 'pob', code, ...pasteBox(configMode), ...(named ? { name: named } : {}) })
      }
      return
    }
    const linkError = siteLinkError(text)
    if (linkError) {
      setError(linkError)
      return
    }
    // A Path of Building code is a second real source, not a lesser one: it
    // carries 106 computed PlayerStat values including every maximum-hit-taken
    // figure. This used to be rejected on the false claim that it carried none.
    if (looksLikePobCode(text)) {
      const named = name.trim()
      onResult({ ok: true, kind: 'pob', code: text, ...pasteBox(configMode), ...(named ? { name: named } : {}) })
      return
    }

    try {
      onResult({ ok: true, kind: 'ninja', data: JSON.parse(text) })
    } catch {
      setError(BAD_PASTE)
    }
  }

  async function importPaste(e: React.FormEvent) {
    e.preventDefault()
    await submitPasteText(paste)
  }

  async function tryExample() {
    setError(null)
    setBusy(true)
    const code = await fetchExampleCode()
    setBusy(false)
    if (!code) return setError('Could not load the example character.')
    setPaste(code)
    await submitPasteText(code)
  }

  return (
    <div ref={rootRef} data-surface="data" className="card p-4 sm:p-5">
      {URL_TAB_SHOWN ? (
        <Segmented
          kind="tabs"
          label="Import method"
          options={IMPORT_METHODS}
          value={mode}
          onChange={(m) => {
            setMode(m)
            setError(null)
          }}
          idBase="import"
          className="mb-3"
        />
      ) : null}

      <div {...(URL_TAB_SHOWN ? tabPanelProps('import', mode) : {})}>
        {mode === 'url' ? (
          <form onSubmit={importUrl} className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="url"
              inputMode="url"
              value={url}
              onFocus={(e) => { lastFieldRef.current = e.currentTarget }}
                onChange={(e) => setUrl(e.target.value)}
              placeholder="https://poe.ninja/poe2/profile/Account-1234/league/character/Name"
              aria-label="poe.ninja character URL"
              aria-invalid={shownError ? true : undefined}
              aria-describedby={shownError ? 'import-error' : undefined}
              aria-busy={busy}
              className="flex-1"
            />
            <Button type="button" onClick={() => void pasteUrl()} disabled={busy}>
              Paste
            </Button>
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? 'Analysing…' : 'Analyse'}
            </Button>
          </form>
        ) : (
          <form onSubmit={(e) => void importPaste(e)} className="flex flex-col gap-2" aria-label="Paste a code">
            <label htmlFor="import-paste" className="text-sm text-ink">
              PoB code, build link or character JSON
            </label>
            <p id="import-code-help" className="text-xs leading-relaxed text-ink-dim">
              No code yet?{' '}
              <a href={NINJA_BUILDS_URL} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">
                Find your character on poe.ninja
              </a>{' '}
              and copy its Path of Building import code.
            </p>
            <Textarea
              value={paste}
              onFocus={(e) => { lastFieldRef.current = e.currentTarget }}
              onChange={(e) => setPaste(e.target.value)}
              id="import-paste"
              rows={3}
              placeholder="Paste it here. In the PoB2 app: Import/Export, then Generate"
              aria-invalid={shownError ? true : undefined}
              aria-describedby={shownError ? 'import-code-help import-pob-hint import-error' : 'import-code-help import-pob-hint'}
              aria-busy={busy}
              className="font-mono"
            />
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <div className="flex flex-1 flex-col gap-1">
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Character name (optional)"
                  aria-label="Character name (optional)"
                  aria-describedby="import-name-hint"
                  autoComplete="off"
                  maxLength={40}
                />
                <p id="import-name-hint" className="text-xs leading-relaxed text-ink-dim">
                  {name.trim() ? 'Saved to your history under this name.' : "Add a name to save it to history; without one it won't be saved."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start">
                <Button type="button" disabled={busy} onClick={() => void tryExample()}>
                  Try an example character
                </Button>
                <Button type="submit" variant="primary" disabled={busy}>
                  Analyse code
                </Button>
              </div>
            </div>
            {/* C11, C18: the main button comes before the config choice, so it is on a phone's first screen and nobody
                has to decide on config before seeing a result. The caption says a new player can leave it. */}
            <p className="mt-1 text-xs leading-relaxed text-ink-dim">Optional: the config the numbers use. If you aren&apos;t sure, leave it on poe.ninja config.</p>
            <Segmented
              kind="toggle"
              label="Config the numbers use"
              options={CONFIG_OPTIONS}
              value={configMode}
              onChange={(m) => {
                setConfigMode(m)
                try {
                  window.localStorage.setItem(CONFIG_KEY, m)
                } catch {
                  // The toggle still works for this visit.
                }
              }}
              className="seg-thirds"
            />
            <p id="import-pob-hint" className="text-xs leading-relaxed text-ink-dim">
              {configMode === 'ninja' ? (
                <>
                  A poe.ninja code already uses{' '}
                  <Link href="/methodology#pob-config" className="text-accent underline underline-offset-2">
                    poe.ninja&apos;s rules
                  </Link>
                  . From the PoB2 app, export with Config set to them, or pick My own config.
                </>
              ) : configMode === 'own' ? (
                'The sheet lists the config saved in your code and adds no other conditions.'
              ) : (
                'No config is assumed. The sheet shows the numbers as your code has them.'
              )}
            </p>
          </form>
        )}

        {mode === 'url' && NINJA_IMPORT_BLOCKED ? (
          <p className="mt-2 text-xs leading-relaxed text-ink-dim">
            poe.ninja blocks URL imports right now. Paste a Path of Building code instead.
          </p>
        ) : null}

        {recentsFor(recents, mode).length > 0 ? (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-ink-mute">Recent:</span>
            {recentsFor(recents, mode).map((r) => (
              <Button
                key={r.key}
                size="sm"
                disabled={busy}
                onClick={() =>
                  r.code ? onResult({ ok: true, kind: 'pob', code: r.code, name: r.name, box: r.box, config: r.config }) : void runImport(r.url)
                }
                title={r.code ? `${r.name} (PoB code)` : r.url}
                className="font-medium text-ink-dim"
              >
                {r.name}
                {r.level ? <span className="text-ink-mute"> · {r.level}</span> : null}
              </Button>
            ))}
          </div>
        ) : null}

        {fetching && !busyInfo ? (
          <p role="status" className="mt-2 flex flex-wrap items-center gap-2 text-xs leading-relaxed text-ink-dim">
            <span>Fetching code from {fetching}…</span>
            <Button size="sm" onClick={() => abortRef.current?.abort()}>
              Cancel
            </Button>
          </p>
        ) : null}

        {busyInfo ? (
          <p role="status" className="mt-2 flex flex-wrap items-center gap-2 text-xs leading-relaxed text-ink-dim">
            <span>
              {fetching ?? 'poe.ninja'} is busy, retrying in {busyInfo.seconds} s (try {busyInfo.step} of {busyInfo.of})
            </span>
            <Button size="sm" onClick={() => abortRef.current?.abort()}>
              Cancel
            </Button>
          </p>
        ) : null}

        {shownError ? (
          <p id="import-error" role="alert" className="mt-2 text-xs leading-relaxed text-danger">
            {shownError}
            {errorPage ? (
              <>
                {' '}
                <a href={errorPage} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">
                  Open that page
                </a>
              </>
            ) : null}
          </p>
        ) : null}
        {error && canPaste && mode === 'url' ? (
          <Button
            size="sm"
            className="mt-2"
            onClick={() => {
              setMode('paste')
              setCanPaste(false)
              // The paste box mounts on the next render; focus it there.
              requestAnimationFrame(() => document.getElementById('import-paste')?.focus())
            }}
          >
            Paste a code instead
          </Button>
        ) : null}

        <p className="mt-2 text-[length:var(--fs-11)] leading-relaxed text-ink-mute">
          {mode === 'url' ? (
            <>
              Example:{' '}
              <button
                type="button"
                onClick={() => setUrl(EXAMPLE)}
                aria-label={`Use this example: ${EXAMPLE}`}
                className="text-accent underline underline-offset-2 transition-opacity hover:opacity-80"
              >
                {EXAMPLE}
              </button>
              {' '}
              — fetched through a small proxy. If that&apos;s down, paste the data instead.
            </>
          ) : (
            'Runs entirely in your browser, on what you paste here.'
          )}
        </p>
      </div>
    </div>
  )
}
