/**
 * B1, the verdict plate: one sentence-case line naming the weakest axis's top finding, and a short note under each
 * grade seal. Pure; every figure comes from the axes passed in, nothing is typed by the web app.
 *
 * The weakest axis is the one with the lowest grade (D < C < B < A < S); a tie goes to the lower score on a 0–100
 * scale, then to the fixed order defence, damage, gear (the order a death outranks a slow kill outranks a waste).
 * A defence range counts at its worst grade. An ungraded axis takes no part.
 */

import type { Grade } from '../gear/grade.js'
import type { DefenseSummary } from '../defense/index.js'
import type { DamageAxis } from '../score/damage-axis.js'
import type { DefenceAxis } from '../score/defence-axis.js'
import type { GearReview } from './gear-review.js'
import { resistanceTypesOf } from '../gear/score.js'

export type VerdictAxis = 'defence' | 'gear' | 'damage'

export interface Verdict {
  /** The axis the verdict is about; null when no axis was graded. */
  axis: VerdictAxis | null
  /** One short sentence, sentence case, ending in a full stop. */
  text: string
  /** What to do about it (the tip's fix, the swap's replacement line, the damage sentence), for the line under the verdict. Null when none. */
  detail: string | null
}

export interface VerdictInput {
  defence: Pick<DefenceAxis, 'score' | 'grade' | 'range' | 'tips' | 'sentence'> | null
  defense: Pick<DefenseSummary, 'maxHits' | 'resistances'>
  gear: { axis: Pick<GearReview['axis'], 'score' | 'grade'>; swaps: readonly Pick<GearReview['swaps'][number], 'slotLabel' | 'kind' | 'line' | 'candidates' | 'belowCapAfter'>[]; report: { slots: readonly { slotLabel: string; grade: Grade | null; score: number | null }[] } } | null
  damage: Pick<DamageAxis, 'score' | 'grade' | 'rows' | 'sentence'> | null
}

const RANK: Record<Grade, number> = { D: 0, C: 1, B: 2, A: 3, S: 4 }
const ORDER: VerdictAxis[] = ['defence', 'damage', 'gear']
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const num = (n: number) => Math.round(n).toLocaleString('en-US')
const secs = (s: number) => (s < 0.1 ? 'under 0.1' : s < 10 ? s.toFixed(1) : num(s))

/** Each graded axis as a grade and a 0–100 score; ungraded axes are left out. */
function graded(i: VerdictInput): { axis: VerdictAxis; grade: Grade; score: number }[] {
  const out: { axis: VerdictAxis; grade: Grade; score: number }[] = []
  if (i.defence) {
    if (i.defence.grade && i.defence.score !== null) out.push({ axis: 'defence', grade: i.defence.grade, score: i.defence.score * 100 })
    else if (i.defence.range) out.push({ axis: 'defence', grade: i.defence.range.worst, score: i.defence.range.min * 100 })
  }
  if (i.gear?.axis.grade && i.gear.axis.score !== null) out.push({ axis: 'gear', grade: i.gear.axis.grade, score: i.gear.axis.score })
  if (i.damage) out.push({ axis: 'damage', grade: i.damage.grade, score: i.damage.score })
  return out
}

export function weakestAxis(i: VerdictInput): VerdictAxis | null {
  const all = graded(i)
  all.sort((a, b) => RANK[a.grade] - RANK[b.grade] || a.score - b.score || ORDER.indexOf(a.axis) - ORDER.indexOf(b.axis))
  return all[0]?.axis ?? null
}

function defenceVerdict(i: VerdictInput): Omit<Verdict, 'axis'> {
  const tip = i.defence?.tips[0]
  if (!tip) return { text: 'No big gaps in your defences.', detail: i.defence?.sentence ?? null }
  if (tip.kind === 'weak-hit') {
    const hit = i.defense.maxHits.find((h) => h.type === tip.type)
    const at = hit && hit.value > 0 ? `, at ${num(hit.value)}` : ''
    // The tip leads with the same hit; the line under the verdict keeps only its fix.
    const cut = tip.text.indexOf('. ')
    const fix = cut === -1 ? '' : tip.text.slice(cut + 2)
    return { text: `${cap(tip.type)} hits kill you first${at}.`, detail: fix || tip.text }
  }
  const r = i.defense.resistances.find((x) => x.type === tip.type)
  const short = r && typeof r.value === 'number' && typeof r.max === 'number' ? r.max - r.value : null
  return { text: short !== null && short > 0 ? `${cap(tip.type)} resistance is ${short}% under the cap.` : `${cap(tip.type)} resistance is under the cap.`, detail: tip.text }
}

function resLabel(statId: string): string {
  const types = resistanceTypesOf(statId)
  return types.length === 1 ? `${types[0]} resistance` : 'resistance'
}

function gearVerdict(i: VerdictInput): Omit<Verdict, 'axis'> {
  const swap = i.gear?.swaps[0]
  if (swap) {
    const slot = swap.slotLabel.toLowerCase()
    const text =
      swap.kind === 'over-cap' && swap.line.wasted !== null
        ? `Your ${slot} wastes ${swap.line.wasted}% ${resLabel(swap.line.statId)} over the cap.`
        : `A line on your ${slot} does nothing for your build.`
    const c = swap.candidates[0]
    const drop = swap.belowCapAfter.length ? ` That drops ${swap.belowCapAfter.map((b) => `${b.type} resistance ${b.points}%`).join(' and ')} below the cap, so make it up elsewhere.` : ''
    return { text, detail: c ? `Recraft that line as ${c.text ?? c.modId}.${drop}` : null }
  }
  const low = (i.gear?.report.slots ?? []).filter((s) => s.score !== null).sort((a, b) => a.score! - b.score!)[0]
  if (low?.grade) return { text: `Your weakest item is your ${low.slotLabel.toLowerCase()}, at ${low.grade}.`, detail: null }
  return { text: 'Your gear has no wasted lines.', detail: null }
}

function damageVerdict(i: VerdictInput): Omit<Verdict, 'axis'> {
  const d = i.damage!
  const hardest = d.rows.reduce((a, b) => (b.score < a.score ? b : a))
  return { text: `A tier ${hardest.tier} rare takes you ${secs(hardest.ttk)} s to kill.`, detail: d.sentence }
}

/** The verdict: the weakest graded axis's top finding, as one short sentence. */
export function verdict(i: VerdictInput): Verdict {
  const axis = weakestAxis(i)
  if (axis === 'gear') return { axis, ...gearVerdict(i) }
  if (axis === 'damage') return { axis, ...damageVerdict(i) }
  if (axis === 'defence') return { axis, ...defenceVerdict(i) }
  return { axis: null, text: 'Not enough in this code to grade the build.', detail: null }
}

/** The short reason under each grade seal ("84% of the rubric", "7 of 9 items graded", "A rare dies in 0.2 s"). */
export function sealNotes(i: {
  defence: Pick<DefenceAxis, 'score' | 'range'> | null
  gear: { axis: Pick<GearReview['axis'], 'graded' | 'total' | 'grade'> } | null
  damage: Pick<DamageAxis, 'rows' | 'score'> | null
}): Record<VerdictAxis, string | null> {
  const pct = (n: number) => `${Math.round(n * 100)}%`
  const defence = i.defence
    ? i.defence.score !== null
      ? `${pct(i.defence.score)} of the rubric`
      : i.defence.range
        ? `${pct(i.defence.range.min)}–${pct(i.defence.range.max)} of the rubric`
        : null
    : null
  const gear = i.gear && i.gear.axis.grade ? `${i.gear.axis.graded} of ${i.gear.axis.total} items graded` : null
  const hardest = i.damage?.rows.length ? i.damage.rows.reduce((a, b) => (b.score < a.score ? b : a)) : null
  const damage = hardest ? `A rare dies in ${secs(hardest.ttk)} s` : null
  return { defence, gear, damage }
}
