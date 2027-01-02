'use client'

import { fetchPobEngine, withQuestRewards, type PobEngineResult } from '@poe2/core'
import { calcInBrowser, ENGINE_POB_COMMIT } from './pobEngineBrowser'
import { pickTransport, POB_ENGINE_BASE } from './usePobEngine'
import { questRewardsFor } from './questRewards'

/**
 * Calculate one edited PoB code (the item builder's damage button). Same transports as the Damage tab's engine, but it
 * never touches that tab's status: the answer goes back to the caller. Throws when no engine is available.
 * `original` is the code `edited` was made from: it decides which quest rewards are added, as for its own run.
 */
export async function calcEditedCode(original: string, edited: string, signal: AbortSignal): Promise<PobEngineResult> {
  const first = pickTransport()
  if (!first) throw new Error('The PoB engine is not available on this device.')
  const code = await withQuestRewards(edited, await questRewardsFor(original))
  const viaServer = () => fetchPobEngine(code, { baseUrl: POB_ENGINE_BASE, fetch: (i, init) => fetch(i, init), signal, expectedCommit: ENGINE_POB_COMMIT })
  if (first === 'server') return viaServer()
  try {
    return await calcInBrowser(code, { signal })
  } catch (err) {
    const kind = (err as Error & { kind?: string }).kind
    if (POB_ENGINE_BASE && !signal.aborted && (kind === 'load' || kind === 'fatal')) return viaServer()
    throw err
  }
}
