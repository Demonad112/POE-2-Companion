/**
 * PoB2's calc engine in the visitor's browser: packages/pob-calc (PoB2's Lua on PUC Lua 5.2 in WebAssembly,
 * in a module worker), served from this site under `/pob-calc/<release id>/` (`scripts/fetch-pob-calc.mjs`).
 *
 * It answers in the server engine's shape, so `parsePobEngineResult` and `applyPobEngine` take it unchanged and
 * its figures keep provenance `pob-calc`. Decided 2026-11-27 (owner): "Lift 'no PoB in the browser' and implement the
 * browser engine plan? Yes, browser engine + fallback path". The server engine stays as the fallback transport.
 *
 * Cost on first use: ~3.8 MB download (then the worker's Cache Storage), ~3 s to start PoB, then ~20 s for every skill
 * group, and 370-530 MB of wasm memory. So it runs only where that memory is likely there (`browserEngineSuitable`).
 */

import { parsePobEngineResult, type PobEngineResult } from '@poe2/core'
import lockJson from '../../pob-calc.lock.json'
import dataVersion from '../../../../packages/data/generated/version.json'
import { BASE_PATH } from './basePath'

/** `sha256` is null until a release is pinned, so its JSON type would be `null` alone. */
const lock: { tag?: string; pinCommit: string; sha256: string | null } = lockJson
const sha = typeof lock.sha256 === 'string' && /^[0-9a-f]{64}$/.test(lock.sha256) ? lock.sha256 : null

/**
 * The folder the engine is served from (ends with `/`), named by the release tarball's sha256 so `immutable` caching
 * can never serve one release's unhashed files (`engine.wasm`, `pob-worker.js`) for another. Must match
 * `scripts/fetch-pob-calc.mjs` `releaseId`.
 */
export const POB_CALC_DIR = `${BASE_PATH}/pob-calc/${sha ? sha.slice(0, 16) : 'unpinned'}/`

/** What the first run downloads, as the page says it (`pob-calc.js`: ~3.8 MB). */
export const ENGINE_DOWNLOAD = 'about 4 MB'

/** The PoB2 commit the pinned engine release runs (`pob-calc.lock.json` `pinCommit`). */
export const ENGINE_POB_COMMIT: string = lock.pinCommit
/** The PoB2 commit the shipped data was extracted from (`generated/version.json` `pobCommit`). */
export const DATA_POB_COMMIT: string | null = (dataVersion as { pobCommit?: string }).pobCommit ?? null

/** `pob-calc-v0.26.0-1` or `v0.23.1-1` → `0.26.0`; null for a tag with no version. Exported for tests. */
export function versionOfTag(tag: string | null | undefined): string | null {
  return /v(\d+\.\d+\.\d+)(?:-\d+)?$/.exec(tag ?? '')?.[1] ?? null
}

/** The PoB2 version the pinned engine release runs (from its tag), else its commit's short id. */
export const ENGINE_POB_VERSION: string = versionOfTag(lock.tag) ?? lock.pinCommit.slice(0, 7)
/** The PoB2 version the shipped data was extracted from (`version.json` `pobVersion`), else its commit's short id. */
export const DATA_POB_VERSION: string = (dataVersion as { pobVersion?: string }).pobVersion ?? DATA_POB_COMMIT?.slice(0, 7) ?? 'unknown'
/** The shipped tree's version (`version.json` `treeVersion`, `1_0` → `1.0`). */
export const DATA_TREE_VERSION: string = String((dataVersion as { treeVersion?: string }).treeVersion ?? 'unknown').replace(/_/g, '.')

/**
 * C2: the one line under the character banner naming the engine and the data, e.g.
 * "Calc engine PoB2 0.26.0 · Data PoB2 0.26.0 / tree 1.0 · on". `on` is whether this build runs the engine at all.
 */
export function engineDataLine({
  engine = ENGINE_POB_VERSION,
  data = DATA_POB_VERSION,
  tree = DATA_TREE_VERSION,
  on,
}: {
  engine?: string
  data?: string
  tree?: string
  on: boolean
}): string {
  return `Calc engine PoB2 ${engine} · Data PoB2 ${data} / tree ${tree} · ${on ? 'on' : 'off'}`
}

/** The same line in player words, for above the tabs. Advanced carries the full one. */
export function playerEngineLine({ engine = ENGINE_POB_VERSION, tree = DATA_TREE_VERSION, on }: { engine?: string; tree?: string; on: boolean }): string {
  return `${on ? `Calculator: Path of Building ${engine}` : 'Calculator off'} · Passive tree ${tree}`
}

/**
 * True when the engine and the data come from the same PoB2 commit. When they differ (the data moved to a new PoB
 * release before the engine did), the engine stays off: it would calculate a code against another PoB's tree, items
 * and formulas than the analysis around it, and its numbers would be shown as authoritative. Exported for tests.
 */
export function engineMatchesData(engine: string = ENGINE_POB_COMMIT, data: string | null = DATA_POB_COMMIT): boolean {
  return typeof data === 'string' && data.length > 0 && engine === data
}

/** False when the build has no engine files: no release pinned, unless a local tarball was unpacked (dev, e2e). */
export const POB_CALC_AVAILABLE = sha !== null || process.env.NEXT_PUBLIC_POB_CALC_LOCAL === '1'

export type BrowserEnginePhase = 'download' | 'start' | 'calc'

/** The part of `pob-calc.js`'s API used here. */
export interface PobCalcModule {
  init(opts: { baseUrl?: string; onProgress?: (p: { phase: string; loaded: number; total: number }) => void }): Promise<unknown>
  calc(code: string, opts?: { groups?: boolean }): Promise<unknown>
  terminate(): void
}

/** An error from the browser engine. `kind`: 'decode', 'engine', 'fatal' (crash or out of memory), 'load' (no engine files). */
export class BrowserEngineError extends Error {
  constructor(
    message: string,
    readonly kind: string,
  ) {
    super(message)
    this.name = 'BrowserEngineError'
  }
}

interface Env {
  WebAssembly?: unknown
  Worker?: unknown
  navigator?: { deviceMemory?: number; userAgent?: string; maxTouchPoints?: number }
}

/**
 * Whether this device should run the engine itself. Needs WebAssembly and module workers, and ~530 MB of headroom:
 * 4 GB or more where the browser reports its memory (Chromium); iPhones and iPads report nothing and kill tabs that
 * size, so they don't (they use the server engine when one is configured).
 */
export function browserEngineSuitable(env: Env = globalThis as Env): boolean {
  if (!env.WebAssembly || typeof env.Worker !== 'function') return false
  const nav = env.navigator
  if (typeof nav?.deviceMemory === 'number') return nav.deviceMemory >= 4
  const ua = nav?.userAgent ?? ''
  if (/iPhone|iPad|iPod/.test(ua)) return false
  // iPadOS reports a desktop Safari user agent; touch points give it away.
  if (/Macintosh/.test(ua) && (nav?.maxTouchPoints ?? 0) > 1) return false
  return true
}

let loading: Promise<PobCalcModule> | null = null

function loadModule(): Promise<PobCalcModule> {
  if (!loading) {
    const url = new URL(`${POB_CALC_DIR}pob-calc.js`, location.href).href
    loading = import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url).catch((err: Error) => {
      loading = null
      throw new BrowserEngineError(`the engine files could not be loaded (${err.message})`, 'load')
    }) as Promise<PobCalcModule>
  }
  return loading
}

type Caller = {
  resolve: (r: PobEngineResult) => void
  reject: (e: unknown) => void
  onPhase: ((phase: BrowserEnginePhase) => void) | undefined
}

/** One calculation: one code (already adjusted for quest rewards), shared by every caller asking for it. */
type Job = {
  code: string
  mod: PobCalcModule
  callers: Set<Caller>
  phase?: BrowserEnginePhase
}

// This module owns the worker's requests: one at a time (`queue[0]` while `busy`), so cancelling one caller can't take
// another's work.
const queue: Job[] = []
let busy = false

const abortError = () => Object.assign(new Error('aborted'), { name: 'AbortError' })

function browserError(err: unknown): BrowserEngineError {
  if (err instanceof BrowserEngineError) return err
  const e = err as Error & { kind?: string }
  // A crash message can carry a whole CSP header or stack; the status line needs the gist.
  const msg = (e.message || 'the engine failed').replace(/\s+/g, ' ')
  return new BrowserEngineError(msg.length > 160 ? `${msg.slice(0, 157)}…` : msg, e.kind ?? 'fatal')
}

const phase = (job: Job, next: BrowserEnginePhase) => {
  job.phase = next
  for (const c of job.callers) c.onPhase?.(next)
}

async function perform(job: Job): Promise<PobEngineResult> {
  let started = false
  phase(job, 'download')
  await job.mod.init({
    baseUrl: new URL(POB_CALC_DIR, location.href).href,
    onProgress: (p) => {
      if (!started && (p.phase === 'unpack' || p.phase === 'start')) {
        started = true
        phase(job, 'start')
      }
    },
  })
  if (!job.callers.size) throw abortError()
  phase(job, 'calc')
  return parsePobEngineResult(await job.mod.calc(job.code, { groups: true }))
}

async function next(): Promise<void> {
  const job = queue[0]
  if (busy || !job) return
  busy = true
  try {
    const result = await perform(job)
    for (const c of job.callers) c.resolve(result)
  } catch (err) {
    const error = browserError(err)
    // A crashed or out-of-memory engine is dropped; the next job boots a fresh one.
    if (error.kind === 'fatal') job.mod.terminate()
    for (const c of job.callers) c.reject(error)
  }
  queue.shift()
  busy = false
  void next()
}

/** A caller gave up. The work goes on for the others; with none left it is dropped, or ended if already running. */
function leave(job: Job, caller: Caller) {
  job.callers.delete(caller)
  const at = queue.indexOf(job)
  if (job.callers.size || at < 0) return
  // A calc can't be cancelled midway; terminating frees the ~500 MB. What waits is still in our queue, not the worker's.
  if (at === 0 && busy) job.mod.terminate()
  else queue.splice(at, 1)
}

/**
 * Run one code through the engine, every skill group included. Calls for the same code share one run, and aborting
 * one leaves the others' work alone.
 */
export async function calcInBrowser(
  code: string,
  {
    signal,
    onPhase,
    load = loadModule,
  }: { signal?: AbortSignal; onPhase?: (phase: BrowserEnginePhase) => void; load?: () => Promise<PobCalcModule> } = {},
): Promise<PobEngineResult> {
  if (signal?.aborted) throw abortError()
  const mod = await load()
  if (signal?.aborted) throw abortError()
  const input = code.trim()
  let job = queue.find((j) => j.code === input && j.callers.size)
  if (!job) queue.push((job = { code: input, mod, callers: new Set() }))
  const shared = job
  return new Promise<PobEngineResult>((resolve, reject) => {
    const caller: Caller = { resolve, reject, onPhase }
    shared.callers.add(caller)
    // After the answer this finds no job to leave and rejects a settled promise: both do nothing.
    signal?.addEventListener(
      'abort',
      () => {
        reject(abortError())
        leave(shared, caller)
      },
      { once: true },
    )
    if (shared.phase) onPhase?.(shared.phase)
    void next()
  })
}
