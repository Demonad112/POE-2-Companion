/**
 * Batch 3.5, the Overview's two plain-words blocks. "What your build is" is one sentence from the ascendancy, the main
 * skill, its damage mix and the defence layers; "Next 3 steps" picks from advice already computed, in the plan's order
 * (defence fix, gear tip, damage, then more defence fixes). Pure; nothing here invents a figure.
 */

import type { DamageAxis } from '../score/damage-axis.js'
import type { DefenceAxis, DefenceTip } from '../score/defence-axis.js'
import type { SkillDamage } from '../dps/index.js'
import type { StatSwap } from './swaps.js'
import type { CostKind } from '../recommend/types.js'

export interface NextStep {
  area: 'defence' | 'gear' | 'damage' | 'clear'
  text: string
  /** For a defence step: the tip's kind and type, so the web can find the finding (and trade search) behind it. */
  tip?: { kind: DefenceTip['kind']; type: DefenceTip['type'] }
  /** For a step drawn from a ranked finding: its id, so the web can find it for the trade search. */
  findingId?: string
  /**
   * What the step costs, from the finding behind it (`Recommendation.cost.kind`) or the swap's own cost (B3). Absent
   * when nothing behind the step prices it or its cost is `unknown`: the web then shows no chip.
   */
  cost?: Exclude<CostKind, 'unknown'>
}

export const NEXT_STEP_LIMIT = 3
/** Damage joins the steps below this score (under an A on the S–D scale: B, C or D). */
const DAMAGE_STEP_BELOW = 70

export function buildSummary(i: { className: string | null; skill: Pick<SkillDamage, 'name' | 'dominantType' | 'damageSplit'> | null; life: number | null; energyShield: number | null }): string | null {
  const who = i.className ? `A ${i.className}` : 'A character'
  const top = i.skill?.damageSplit.find((d) => d.type === i.skill?.dominantType)
  const mix = i.skill?.dominantType ? `, mostly ${i.skill.dominantType} damage${top ? ` (${Math.round(top.percent)}%)` : ''}` : ''
  const layers = [i.life ? 'life' : null, i.energyShield ? 'energy shield' : null].filter(Boolean).join(' and ')
  if (!i.className && !i.skill && !layers) return null
  return `${who}${i.skill ? ` using ${i.skill.name}${mix}` : ''}${layers ? `, on ${layers}${layers === 'life' ? ' only' : ''}` : ''}.`
}

/** A ranked finding the step picker may draw on when the three fixed sources leave a gap. */
export interface StepFinding {
  id: string
  area: 'defence' | 'gear' | 'damage'
  /** The action's lead clause, whole. */
  text: string
  /** The stat it moves, when it has one (`chaosResistance`): a finding on a stat a defence tip already names is skipped. */
  stat?: string
  /** The finding's `cost.kind`. */
  cost?: CostKind
}

/**
 * Up to three steps, always three when the build has enough to say. Order: the verdict's own fix when it is gear or
 * damage (C3), then the top defence tip, the top gear swap,
 * the damage lever (when damage grades under an A), then a second defence tip on a different damage type (a chaos hit
 * tip and a chaos resistance tip are one fix), then the engine's ranked gear and damage findings, then whatever
 * defence tips are left.
 */
export function nextSteps(i: {
  defence: Pick<DefenceAxis, 'tips'> | null
  swaps: readonly (Pick<StatSwap, 'sentence' | 'plain'> & { costKind?: StatSwap['costKind'] })[]
  damage: Pick<DamageAxis, 'score'> | null
  damageLever?: string | null
  /** The cost kind of the damage finding the lever comes from. */
  damageLeverCost?: CostKind | null
  findings?: readonly StepFinding[]
  /** Areas whose data did not load: an empty list must not read as all fine. */
  unchecked?: readonly ('gear' | 'damage')[]
  /** C3: the verdict's axis (`weakestAxis`). Its step comes first, so the headline and step 1 name the same fix. */
  lead?: 'defence' | 'gear' | 'damage' | null
}): NextStep[] {
  const known = (k: CostKind | null | undefined): { cost?: Exclude<CostKind, 'unknown'> } => (k && k !== 'unknown' ? { cost: k } : {})
  // A resistance tip is priced by the finding that raises the same resistance; a weak-hit tip has no one finding behind it.
  const tipCost = (t: DefenceTip) => (t.kind === 'weak-hit' ? {} : known(i.findings?.find((f) => f.stat === `${t.type}Resistance`)?.cost))
  // A weak hit type whose resistance is short is one fix, and the resistance is the concrete one (it has a trade search).
  const all = i.defence?.tips ?? []
  const tips = all.filter((t) => !(t.kind === 'weak-hit' && all.some((g) => g.kind !== 'weak-hit' && g.type === t.type)))
  const defenceStep = (t: DefenceTip): NextStep => ({ area: 'defence', text: t.text, tip: { kind: t.kind, type: t.type }, ...tipCost(t) })
  const steps: NextStep[] = []
  const has = (text: string) => steps.some((s) => s.text === text)
  const tipTypes = () => new Set(steps.flatMap((s) => (s.tip ? [s.tip.type] : [])))
  const full = () => steps.length >= NEXT_STEP_LIMIT
  const push = (s: NextStep) => {
    if (!full() && !has(s.text)) steps.push(s)
  }
  const damageStep = (): NextStep | null => (i.damageLever ? { area: 'damage', text: `Raise damage: ${i.damageLever}`, ...known(i.damageLeverCost) } : null)
  if (i.lead === 'gear' && i.swaps[0]) push({ area: 'gear', text: i.swaps[0].plain, ...known(i.swaps[0].costKind) })
  if (i.lead === 'damage' && i.damage && damageStep()) push(damageStep()!)
  if (tips[0]) push(defenceStep(tips[0]))
  if (i.swaps[0]) push({ area: 'gear', text: i.swaps[0].plain, ...known(i.swaps[0].costKind) })
  if (i.damage && i.damage.score < DAMAGE_STEP_BELOW && damageStep()) push(damageStep()!)
  for (const t of tips.slice(1)) if (!tipTypes().has(t.type)) push(defenceStep(t))
  const named = new Set(tips.map((t) => `${t.type}Resistance`))
  for (const f of i.findings ?? []) {
    if (f.area === 'defence' || (f.stat && named.has(f.stat))) continue
    push({ area: f.area, text: f.text, findingId: f.id, ...known(f.cost) })
  }
  for (const t of tips.slice(1)) push(defenceStep(t))
  if (!steps.length) {
    const text = i.unchecked?.length
      ? `Couldn't check ${i.unchecked.join(' or ')} this time. Retry, or check again later.`
      : 'Nothing urgent. Keep levelling and check again after your next upgrade.'
    return [{ area: 'clear', text }]
  }
  return steps
}
