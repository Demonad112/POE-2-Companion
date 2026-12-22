/**
 * Web audit C3/C4: one list of what is switched off for a character and why, from the three gates that can switch a
 * check off: a character on a newer league line than the data (`capabilitiesFor`), a passive tree the data does not
 * cover (`checkTreeVersion`), and Path of Building's engine not running a pasted code (engine release and data from
 * different PoB2 versions, or a tree the engine does not ship). The web app renders it; the wording lives here.
 */
import type { Capabilities } from './capabilities.js'
import { lineOrder, type NewerLine } from './provenance/line.js'
import type { TreeCheck } from './tree/index.js'

/** Why Path of Building's engine did not run a pasted code. Versions are PoB2 versions (`0.26.0`), or short commits. */
export type EngineGate =
  | { kind: 'mismatch'; engine: string; data: string }
  | { kind: 'unsupported'; declared: string; shipped: string }
  /** The code does not show whether its quest rewards are in its totals (`questRewardPlan`). */
  | { kind: 'quest-rewards' }

export interface DisabledGroup {
  key: 'newer-line' | 'tree' | 'engine'
  /** Plain labels of what is off, in order. */
  checks: string[]
  /** One or two sentences on why. */
  reason: string
}

/** `PassiveTree-1.0@3d6df1a` → `PassiveTree-1.0`: the data pins a commit, a character names only the version. */
const bare = (tree: string | null): string => (tree ?? 'unknown').split('@')[0]!.trim()

/**
 * Why a stale tree check is stale, without calling an older tree newer (C4): an older tree (a 0.5 character on 1.0 data)
 * says so and asks for a fresh export; a newer one waits for the data update; missing nodes alone name no direction.
 */
export function treeMismatchText(t: Pick<TreeCheck, 'treeName' | 'declared' | 'missing'>): string {
  const data = bare(t.treeName)
  if (t.declared) {
    const order = lineOrder(t.declared, t.treeName)
    if (order === -1) return `This character uses an older passive tree (${t.declared}) than the data here (${data}). Export it again from a current Path of Building to check it fully.`
    if (order === 1) return `This character uses a newer passive tree (${t.declared}) than the data here (${data}). It can be checked fully once the data is updated.`
    return `This character uses ${t.declared} and the data here uses ${data}.`
  }
  const n = t.missing.length
  return `${n} of this character’s passive node${n === 1 ? ' is' : 's are'} not in the data here (${data}).`
}

/** Wording for an engine release that runs another PoB2 version than the site's data, naming both (C2). */
export function engineMismatchText(engine: string, data: string): string {
  return (
    `Path of Building’s engine here runs PoB2 ${engine} and the site data is PoB2 ${data}, so it stays off until both use the same release. ` +
    'Damage figures come from your code or are labeled estimates.'
  )
}

/** Wording for a code whose tree the engine does not ship: older or newer, never guessed. */
export function engineTreeText(declared: string, shipped: string): string {
  const order = lineOrder(declared, shipped)
  const what = order === -1 ? 'an older passive tree' : order === 1 ? 'a newer passive tree' : 'another passive tree'
  return `This code is on ${what} (${declared}) than the engine’s (${bare(shipped)}), so only the damage stored in the code is shown.`
}

/** Wording for a code whose totals fit neither with nor without its saved quest rewards. */
export const ENGINE_REWARDS_UNCLEAR_TEXT =
  'This code doesn’t show whether its quest rewards are counted in its totals, so the engine isn’t run on it and only the totals saved in the code are shown.'

/**
 * Everything switched off for this character, grouped by cause. Empty when every check runs.
 * `engine` is null when the engine ran, is still running, or was never going to run (a poe.ninja import, no engine).
 */
export function disabledChecks(
  a: { capabilities: Capabilities; treeCheck: Pick<TreeCheck, 'status' | 'treeName' | 'declared' | 'missing'>; newerLine: NewerLine | null },
  engine: EngineGate | null = null,
): DisabledGroup[] {
  const groups: DisabledGroup[] = []
  const caps = a.capabilities
  if (caps.newerLine && caps.notYet.length) {
    const line = a.newerLine
    groups.push({
      key: 'newer-line',
      checks: caps.notYet,
      reason: line
        ? `This character is on ${line.character} and the game data is ${line.data}. These checks aren’t confirmed for ${line.character} yet.`
        : 'This character is on a newer league line than the game data. These checks aren’t confirmed for it yet.',
    })
  } else if (caps.notYet.length && a.treeCheck.status === 'stale') {
    groups.push({ key: 'tree', checks: caps.notYet, reason: treeMismatchText(a.treeCheck) })
  }
  if (engine) {
    groups.push({
      key: 'engine',
      checks: ['Path of Building engine'],
      reason:
        engine.kind === 'mismatch'
          ? engineMismatchText(engine.engine, engine.data)
          : engine.kind === 'unsupported'
            ? engineTreeText(engine.declared, engine.shipped)
            : ENGINE_REWARDS_UNCLEAR_TEXT,
    })
  }
  return groups
}
