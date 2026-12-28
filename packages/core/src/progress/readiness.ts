/**
 * Grade a character snapshot against the endgame guide's gates.
 *
 * Deliberately snapshot-based: the checklist runs without a live import, so it
 * reads the last recorded snapshot rather than a full analysis. Every check
 * reports what the character has and what the gate wants, so the UI never has
 * to restate a threshold.
 *
 * Only gates with a 1.0 source are graded. The level-85 push and a pinnacle
 * life figure were dropped with their guide rows (no 1.0 guide gives them).
 */

import type { CharacterSnapshot } from './index.js'
import { CHAOS_CRITICAL, ELEMENTAL_RES_CAP, LEVEL_THIRD_ASCENDANCY } from '../thresholds.js'

export type ReadinessMilestone = 'mapping' | 'ascendancy'

export interface ReadinessCheck {
  id: string
  milestone: ReadinessMilestone
  label: string
  /** Null when the snapshot did not record the figure. */
  have: number | null
  need: number
  unit: 'percent' | 'level' | 'raw'
  /** Null when `have` is unknown: neither passed nor failed. */
  pass: boolean | null
}

export interface Readiness {
  checks: ReadinessCheck[]
  /**
   * Milestones where every check passes. False when a check fails; null when
   * none fails but at least one figure is unknown.
   */
  ready: Record<ReadinessMilestone, boolean | null>
}

function check(
  id: string,
  milestone: ReadinessMilestone,
  label: string,
  have: number | null,
  need: number,
  unit: ReadinessCheck['unit'],
): ReadinessCheck {
  return { id, milestone, label, have, need, unit, pass: have === null ? null : have >= need }
}

export function assessReadiness(s: CharacterSnapshot): Readiness {
  const checks: ReadinessCheck[] = [
    check('fire-res', 'mapping', 'Fire resistance capped', s.fire, ELEMENTAL_RES_CAP, 'percent'),
    check('cold-res', 'mapping', 'Cold resistance capped', s.cold, ELEMENTAL_RES_CAP, 'percent'),
    check('lightning-res', 'mapping', 'Lightning resistance capped', s.lightning, ELEMENTAL_RES_CAP, 'percent'),
    check('chaos-floor', 'mapping', 'Chaos resistance not negative', s.chaos, CHAOS_CRITICAL, 'percent'),
    check('level-70', 'ascendancy', 'Level for the 3rd Ascendancy', s.level, LEVEL_THIRD_ASCENDANCY, 'level'),
  ]
  const ready: Record<ReadinessMilestone, boolean | null> = { mapping: true, ascendancy: true }
  for (const c of checks) {
    if (c.pass === false) ready[c.milestone] = false
    else if (c.pass === null && ready[c.milestone] === true) ready[c.milestone] = null
  }
  return { checks, ready }
}

/** The most recent snapshot across every character, or null when none exist. */
export function latestSnapshot(snapshots: readonly CharacterSnapshot[]): CharacterSnapshot | null {
  let best: CharacterSnapshot | null = null
  for (const s of snapshots) if (!best || s.at > best.at) best = s
  return best
}
