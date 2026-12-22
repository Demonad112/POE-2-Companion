/**
 * Health checks (see CONTEXT.md): one fine / needs-work / unknown judgement each about a character, which the web app
 * draws as the constellation. Nothing is measured here that the analysis does not already hold; what it cannot settle
 * is `unknown`, never a pass or a fail.
 */

import type { Analysis } from '../analyze.js'
import { ailmentImmunities, type Ailment } from '../defense/ailments.js'
import type { ResistanceState } from '../defense/index.js'
import type { Grade } from '../gear/grade.js'
import { resGapDamageTaken } from '../score/index.js'
import type { DamageAxis } from '../score/damage-axis.js'
import type { DefenceAxis } from '../score/defence-axis.js'

export type HealthStatus = 'fine' | 'needs-work' | 'unknown'

export const HEALTH_CHECK_IDS = ['fire', 'cold', 'lightning', 'chaos', 'largest-hit', 'damage'] as const
export type HealthCheckId = (typeof HEALTH_CHECK_IDS)[number]

export interface HealthCheck {
  id: HealthCheckId
  status: HealthStatus
  /** The figure behind the judgement, as text. Null when the source did not report it. */
  value: string | null
  /** What is wrong, or why it is fine or unknown. */
  problem: string
  /** What to do about it. Null when there is nothing to do. */
  nextStep: string | null
}

export interface HealthInput {
  analysis: Pick<Analysis, 'defense' | 'keystones'>
  defence: DefenceAxis
  damage: DamageAxis | null
  /** True while the damage grade is still being worked out. */
  damagePending?: boolean
  /** True when the monster data failed to load, so no damage grade can be worked out. */
  damageDataFailed?: boolean
  /** The action of the top damage finding, when there is one. */
  damageLever?: string | null
}

const FINE_GRADES: ReadonlySet<Grade> = new Set<Grade>(['S', 'A', 'B'])
const num = (n: number) => Math.round(n).toLocaleString('en-US')
const title = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`

function resistanceCheck(type: 'fire' | 'cold' | 'lightning' | 'chaos', r: ResistanceState | undefined, chaosImmune: boolean): HealthCheck {
  if (type === 'chaos' && chaosImmune) {
    return { id: type, status: 'fine', value: 'Immune', problem: 'Immune to chaos damage, so chaos resistance does not matter.', nextStep: null }
  }
  if (!r || r.value === null || r.max === null || r.underCap === null) {
    return {
      id: type,
      status: 'unknown',
      value: null,
      problem: `${title(type)} resistance was not reported.`,
      nextStep: 'Check it on your in-game character sheet.',
    }
  }
  const value = `${r.value}% of ${r.max}%`
  if (r.underCap > 0) {
    const taken = Math.round(resGapDamageTaken({ value: r.value, max: r.max }) * 100)
    return {
      id: type,
      status: 'needs-work',
      value,
      problem: `${r.underCap}% short of the cap${taken > 0 ? `, so you take ${taken}% more ${type} damage` : ''}.`,
      nextStep: `Add ${r.underCap}% ${type} resistance from gear or the passive tree.`,
    }
  }
  const over = r.overCap && r.overCap > 0 ? ` ${r.overCap}% is over the cap and can be moved elsewhere.` : ''
  return { id: type, status: 'fine', value, problem: `Capped.${over}`, nextStep: null }
}

/** Fine or needs work when the whole grade range sits on one side of the B/C line; unknown when it straddles it. */
function largestHitCheck({ analysis, defence }: HealthInput): HealthCheck {
  const { defense, keystones } = analysis
  const hits = defense.maxHits.filter((h) => h.value > 0 && !(keystones.chaosImmune && h.type === 'chaos'))
  const lowest = keystones.poolUnderstated || !hits.length ? null : hits.reduce((a, b) => (b.value < a.value ? b : a))
  const value = lowest ? `${num(lowest.value)} (${lowest.type})` : null

  const worst = defence.grade ?? defence.range!.worst
  const best = defence.grade ?? defence.range!.best
  let status: HealthStatus = FINE_GRADES.has(worst) ? 'fine' : FINE_GRADES.has(best) ? 'unknown' : 'needs-work'
  // An unreported resistance earns no credit in the grade, so a low grade is then only a lower bound.
  const resistanceUnknown = defense.resistances.some((r) => r.value === null && !(r.type === 'chaos' && keystones.chaosImmune))
  if (status === 'needs-work' && resistanceUnknown) status = 'unknown'

  const graded = `Your defences grade ${defence.letter}.`
  const notReported = lowest ? '' : ' The largest hit you survive is not known.'
  if (status === 'fine') return { id: 'largest-hit', status, value, problem: `${graded}${notReported}`, nextStep: null }
  if (status === 'unknown') {
    const why = resistanceUnknown ? ' Some resistances were not reported, so this cannot be judged.' : ' That could be good or not.'
    return { id: 'largest-hit', status, value, problem: `${graded}${why}${notReported}`, nextStep: defence.tips[0]?.text ?? null }
  }
  return {
    id: 'largest-hit',
    status,
    value,
    problem: `${graded}${notReported}`,
    nextStep: defence.tips[0]?.text ?? 'Add life, energy shield or damage mitigation.',
  }
}

function damageCheck({ damage, damagePending, damageDataFailed, damageLever }: HealthInput): HealthCheck {
  if (!damage) {
    return {
      id: 'damage',
      status: 'unknown',
      value: null,
      problem: damagePending ? 'Still working out your damage.' : damageDataFailed ? 'Not graded: the monster data did not load.' : 'No main-skill damage figure to grade.',
      nextStep: damagePending || damageDataFailed ? null : 'Import a Path of Building code with your main skill selected.',
    }
  }
  const fine = FINE_GRADES.has(damage.grade)
  return {
    id: 'damage',
    status: fine ? 'fine' : 'needs-work',
    value: `${num(damage.dps)} DPS, grade ${damage.letter}`,
    problem: damage.sentence,
    nextStep: fine ? null : (damageLever ?? 'Raise your main skill’s damage; the Damage tab shows what it is made of.'),
  }
}

export function healthChecks(input: HealthInput): HealthCheck[] {
  const { defense, keystones } = input.analysis
  const res = (type: 'fire' | 'cold' | 'lightning' | 'chaos') =>
    resistanceCheck(type, defense.resistances.find((r) => r.type === type), keystones.chaosImmune)
  return [res('fire'), res('cold'), res('lightning'), res('chaos'), largestHitCheck(input), damageCheck(input)]
}

export interface ProvenImmunity {
  ailment: Ailment
  /** Item or passive names that grant it. */
  sources: string[]
}

/**
 * Ailment immunities that are proven for this character. Tree lines count only when the tree data matches the
 * character's tree, because a newer tree can give the same node id different stats.
 */
export function provenImmunities(analysis: Pick<Analysis, 'ailments' | 'items' | 'treeCheck'>): ProvenImmunity[] {
  const statuses = analysis.treeCheck.status === 'current' ? analysis.ailments : ailmentImmunities(analysis.items)
  return statuses.flatMap((a) =>
    a.status === 'immune' ? [{ ailment: a.ailment, sources: [...new Set(a.sources.map((s) => s.itemName))] }] : [],
  )
}

/** What was last known about one character's checks. `mark` identifies the import it came from. */
export interface HealthRecord {
  mark: string
  known: Partial<Record<HealthCheckId, 'fine' | 'needs-work'>>
}

/** A short identifier of the imported figures: the same import gives the same mark. */
export function importMark(analysis: Pick<Analysis, 'identity' | 'model'>): string {
  const text = JSON.stringify([analysis.identity.updatedUtc, analysis.model.pathOfBuildingExport ?? null, analysis.model.defensiveStats ?? null])
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
  return (hash >>> 0).toString(36)
}

/**
 * The checks a new import fixed (needs work before, fine now), and the record to keep. An `unknown` answer does not
 * overwrite what was last known.
 */
export function fixedChecks(
  previous: HealthRecord | null,
  checks: readonly Pick<HealthCheck, 'id' | 'status'>[],
  mark: string,
): { fixed: HealthCheckId[]; record: HealthRecord } {
  const known: HealthRecord['known'] = { ...previous?.known }
  const fixed: HealthCheckId[] = []
  for (const c of checks) {
    if (c.status === 'unknown') continue
    if (previous && previous.mark !== mark && previous.known[c.id] === 'needs-work' && c.status === 'fine') fixed.push(c.id)
    known[c.id] = c.status
  }
  return { fixed, record: { mark, known } }
}
