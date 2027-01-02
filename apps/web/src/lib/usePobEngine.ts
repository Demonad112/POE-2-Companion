'use client'

/**
 * PoB's own calc engine for a pasted code. Two transports, one answer shape (`PobEngineResult`):
 *   - browser (default): PoB2 in WebAssembly in a worker on this device (`pobEngineBrowser.ts`), when the build ships
 *     the engine files and the device has the memory (`browserEngineSuitable`);
 *   - server (fallback): the PoB engine service via `@poe2/core` `fetchPobEngine`, when `NEXT_PUBLIC_POB_ENGINE_BASE`
 *     is set at build time (its origin is added to `connect-src` by `scripts/csp-hashes.mjs`). Used where the browser
 *     engine is unsuitable, and after the browser engine crashes or runs out of memory.
 * Neither: off.
 *
 * A code stores PoB's damage for its main skill group only; the engine calculates every other group (~25 s in the
 * browser on first use, ~10 s on the server). The analysis runs without it first and runs again once it answers, so
 * nothing waits on it. On phones the browser engine waits for a tap (`startPobEngine`): it is a ~4 MB download and
 * half a gigabyte of memory, on a device that may be on mobile data. A failure is shown as one line on the Damage tab,
 * never as an error over the analysis.
 *
 * The status lives in a small module store so the Damage tab reads it without threading props through every panel.
 */

import { createContext, useContext, useEffect, useSyncExternalStore } from 'react'
import { fetchPobEngine, withQuestRewards, type PobEngineResult } from '@poe2/core'
import dataVersion from '../../../../packages/data/generated/version.json'
import {
  browserEngineSuitable,
  calcInBrowser,
  DATA_POB_COMMIT,
  ENGINE_POB_COMMIT,
  engineMatchesData,
  POB_CALC_AVAILABLE,
  type BrowserEnginePhase,
} from './pobEngineBrowser'
import { reportError } from './errBeacon'
import { questRewardsFor } from './questRewards'

export const POB_ENGINE_BASE = (process.env.NEXT_PUBLIC_POB_ENGINE_BASE || '').replace(/\/+$/, '')

export type PobEngineTransport = 'browser' | 'server'

type Answer = {
  result: PobEngineResult
  where: PobEngineTransport
  /** Set when a code saved before PoB 0.27.0 had its quest rewards added back; `uncounted` names those that couldn't be. */
  questRewards?: { uncounted: string[] }
}

export type PobEngineStatus =
  | { status: 'off' }
  /** A phone: ready to run, waiting for the player to ask for it (`startPobEngine`). */
  | { status: 'tap' }
  | { status: 'loading'; where: PobEngineTransport; phase?: BrowserEnginePhase }
  | ({ status: 'ready' } & Answer)
  /** The code doesn't show whether its quest rewards are in its totals: nothing calculated from it is shown. */
  | { status: 'unclear' }
  | { status: 'error'; message: string; where: PobEngineTransport }
  /** The code's passive tree is not the one the engine and data ship: calculating it would give wrong numbers. */
  | { status: 'unsupported'; declared: string; shipped: string }
  /** The engine release runs another PoB2 commit than the data was extracted from (`engineMatchesData`): it stays off. */
  | { status: 'mismatch'; engine: string; data: string | null }

/** Which transport a device uses first, or null for none. Exported for tests. */
export function pickTransport({
  browserFiles = POB_CALC_AVAILABLE,
  suitable = browserEngineSuitable(),
  serverBase = POB_ENGINE_BASE,
}: { browserFiles?: boolean; suitable?: boolean; serverBase?: string } = {}): PobEngineTransport | null {
  if (browserFiles && suitable) return 'browser'
  if (serverBase) return 'server'
  return null
}

/**
 * C2: whether this build runs Path of Building's engine for a pasted code at all: the engine release and the data come
 * from the same PoB2 commit, and there is a way to run it (engine files shipped, or a server engine). A build-time
 * constant, so the page renders the same on the server and on first client render.
 */
export const ENGINE_ON: boolean = engineMatchesData() && (POB_CALC_AVAILABLE || POB_ENGINE_BASE !== '')

/** Browser errors after which the server is worth a try: no engine files, or a crash / out of memory. */
const fallsBack = (err: Error & { kind?: string }) => err.kind === 'load' || err.kind === 'fatal'

const OFF: PobEngineStatus = { status: 'off' }
// By code, so a character slot never shows the other slot's status (or its result as a baseline).
const statuses = new Map<string, PobEngineStatus>()
const listeners = new Set<() => void>()
function setStatus(code: string, next: PobEngineStatus) {
  statuses.delete(code)
  statuses.set(code, next)
  if (statuses.size > 8) statuses.delete(statuses.keys().next().value!)
  for (const l of listeners) l()
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

// Answers by code for this visit: going back to a code already calculated costs nothing.
const answered = new Map<string, Answer>()

/** Phones wait for a tap; the width is DESIGN.md's phone layout, the pointer keeps narrow desktop windows out. */
const TAP_TO_START_QUERY = '(width < 981px) and (pointer: coarse)'

// One tap covers the visit: both character slots and every code loaded after it.
let tapped = false

/** The player asked for the calculation: starts the engine for whichever codes are waiting. */
export function startPobEngine(): void {
  tapped = true
  for (const l of listeners) l()
}

/** The code of the character slot being rendered: what `usePobEngineStatus` answers for. */
export const PobEngineCode = createContext<string | null>(null)

const useStatusOf = (code: string | null): PobEngineStatus =>
  useSyncExternalStore(subscribe, () => (code ? statuses.get(code) : undefined) ?? OFF, () => OFF)

/** The engine's status for the slot's code (`PobEngineCode`). */
export function usePobEngineStatus(): PobEngineStatus {
  return useStatusOf(useContext(PobEngineCode))
}

/** `1_0` (version.json's `treeVersion`) in the `PassiveTree-1.0` form a character declares. */
export const SHIPPED_TREE = `PassiveTree-${String((dataVersion as { treeVersion?: string }).treeVersion ?? '1_0').replace(/_/g, '.')}`

/**
 * The tree a pasted character declares, when it is not the one this build's engine and data cover; else null.
 * A character with no declared tree (poe.ninja without one, a ruthless tree) is left to the engine.
 */
export function unsupportedTree(raw: unknown, shipped: string = SHIPPED_TREE): string | null {
  const declared = (raw as { charModel?: { passiveTreeName?: unknown } } | null)?.charModel?.passiveTreeName
  return typeof declared === 'string' && declared && declared !== shipped ? declared : null
}

/**
 * Ask the engine about `code` (null: nothing to ask, e.g. a poe.ninja import). Returns the answer once it is in.
 * `declaredTree`: the character's tree when it is not the shipped one (`unsupportedTree`); the engine is then not
 * started, since it would calculate the code against the wrong tree. Neither is it when the engine release and the data
 * come from different PoB2 commits (`engineMatchesData`).
 */
export function usePobEngine(code: string | null, declaredTree: string | null = null): PobEngineResult | null {
  const status = useStatusOf(code)
  const started = useSyncExternalStore(subscribe, () => tapped, () => false)
  useEffect(() => {
    if (!code) return
    const set = (next: PobEngineStatus) => setStatus(code, next)
    if (!engineMatchesData()) {
      set({ status: 'mismatch', engine: ENGINE_POB_COMMIT, data: DATA_POB_COMMIT })
      return
    }
    if (declaredTree) {
      set({ status: 'unsupported', declared: declaredTree, shipped: SHIPPED_TREE })
      return
    }
    const first = pickTransport()
    if (!first) {
      set(OFF)
      return
    }
    const hit = answered.get(code)
    if (hit) {
      set({ status: 'ready', ...hit })
      return
    }
    const waits = first === 'browser' && !started && window.matchMedia(TAP_TO_START_QUERY).matches
    set(waits ? { status: 'tap' } : { status: 'loading', where: first })
    const ctrl = new AbortController()
    const live = () => !ctrl.signal.aborted
    let where: PobEngineTransport = first
    const viaServer = () => {
      where = 'server'
      if (live()) set({ status: 'loading', where: 'server' })
      return fetchPobEngine(engineCode, { baseUrl: POB_ENGINE_BASE, fetch: (i, init) => fetch(i, init), signal: ctrl.signal, expectedCommit: ENGINE_POB_COMMIT })
    }
    // The pasted code stays the status key and the character; this copy of it is only what the engine calculates.
    let engineCode = code
    const run = async (): Promise<{ result: PobEngineResult; where: PobEngineTransport }> => {
      if (first === 'server') return { result: await viaServer(), where: 'server' }
      try {
        const result = await calcInBrowser(engineCode, { signal: ctrl.signal, onPhase: (phase) => live() && set({ status: 'loading', where: 'browser', phase }) })
        return { result, where: 'browser' }
      } catch (err) {
        if (POB_ENGINE_BASE && live() && fallsBack(err as Error & { kind?: string })) return { result: await viaServer(), where: 'server' }
        throw err
      }
    }
    const start = async () => {
      const plan = await questRewardsFor(code)
      if (!live()) return
      if (plan.verdict === 'unclear') {
        set({ status: 'unclear' })
        return
      }
      if (waits) return
      engineCode = await withQuestRewards(code, plan)
      if (!live()) return
      const answer: Answer = { ...(await run()), ...(plan.verdict === 'add' ? { questRewards: { uncounted: plan.uncounted } } : {}) }
      answered.set(code, answer)
      if (answered.size > 8) answered.delete(answered.keys().next().value!)
      if (live()) set({ status: 'ready', ...answer })
    }
    // A run this effect has given up on (the code changed) never writes the status: it belongs to the new code.
    start().catch(
      (err: Error) => {
        if (live() && err.name !== 'AbortError') {
          set({ status: 'error', message: err.message, where })
          reportError('engine')
        }
      },
    )
    return () => ctrl.abort()
  }, [code, declaredTree, started])
  return code && status.status === 'ready' ? (answered.get(code)?.result ?? null) : null
}
