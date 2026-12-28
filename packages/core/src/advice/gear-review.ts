/**
 * What the site shows from Batch 2 (2.4): the gear axis, the per-slot
 * table, at most `GEAR_SCORE.swapShown` stat swaps (each with up to `swapCandidates` options), and each
 * resistance's over-cap shared across the lines that spend it. One call, so every tab reads the same numbers.
 *
 * Pure: the analysis, the mod tiers and the main skill's tags in; nothing is simulated.
 */

import type { Analysis } from '../analyze.js'
import type { ResistanceState } from '../defense/index.js'
import { analyzeItem } from '../gear/analyze.js'
import { gradeFor, resistanceTypesOf, scoreGear, type GearScoreReport, type Grade } from '../gear/score.js'
import type { ModTiers } from '../gear/tiers.js'
import { GEAR_SCORE } from '../thresholds.js'
import type { Recommendation } from '../recommend/types.js'
import { findStatSwaps, type StatSwap } from './swaps.js'

export interface OverCapShare {
  type: ResistanceState['type']
  /** The code's over-cap for this resistance. */
  overCap: number
  /** The item lines that spend it, biggest first, as `scoreGear` spent it: `amount` spare of the line's `value`. */
  lines: { slotLabel: string; amount: number; value: number }[]
  /** Over-cap no item line accounts for (tree, jewels, charms, buffs). */
  other: number
  sentence: string
}

/**
 * The one resistance the Gear card leads with (CHAR-01): its headline and its advice name the same element, the
 * figure is only the points over the cap, and a line that is partly holding the cap is kept, never removed.
 */
export interface OverCapFocus {
  type: ResistanceState['type']
  /** Points over the cap: spare, measured against the code's own cap. */
  wasted: number
  cap: number
  /** The swap for this resistance's wholly spare line, when there is one. */
  swap: StatSwap | null
  headline: string
  /** Basic: the fix and why. Pro: the numbers and what they are measured against. Same shape as the site's `DetailText`. */
  advice: { basic: string; pro: string }
}

export interface GearReview {
  report: GearScoreReport
  /** Mean of the graded slots on the gear score's S–D bands. Null when no slot was graded. */
  axis: { score: number | null; grade: Grade | null; graded: number; total: number }
  swaps: StatSwap[]
  overCap: OverCapShare[]
  focus: OverCapFocus | null
}

export interface GearReviewInput {
  analysis: Pick<Analysis, 'items' | 'defense' | 'model'> & { recommendations?: Pick<Analysis['recommendations'], 'recommendations'> }
  tiers: ModTiers
  /** The main skill's tags (`SupportCatalog.activeTypes`). Null when the catalogue has not loaded. */
  skillTypes: ReadonlySet<string> | null
}

export function gearReview({ analysis, tiers, skillTypes }: GearReviewInput): GearReview {
  const items = analysis.items.map((i) => analyzeItem(i, tiers))
  const resistances = analysis.defense.resistances
  const report = scoreGear({ items, tiers, defensive: analysis.model.defensiveStats, skillTypes, resistances })
  const graded = report.slots.filter((s) => s.score !== null)
  const mean = graded.length ? Math.round((graded.reduce((n, s) => n + s.score!, 0) / graded.length) * 10) / 10 : null
  const swaps = findStatSwaps({ report, items, tiers, resistances }).slice(0, GEAR_SCORE.swapShown)

  const overCap: OverCapShare[] = []
  for (const r of resistances) {
    // Waste is measured against the code's own cap; an unknown cap is never assumed.
    if (typeof r.overCap !== 'number' || r.overCap <= 0 || r.max === null) continue
    const lines = report.slots
      .flatMap((s) => s.wasted)
      .filter((w) => w.kind === 'over-cap' && (w.amount ?? 0) > 0 && resistanceTypesOf(w.statId).includes(r.type))
      .map((w) => ({ slotLabel: w.slotLabel, amount: w.amount!, value: w.value }))
      .sort((a, b) => b.amount - a.amount)
    const other = Math.max(0, r.overCap - lines.reduce((n, l) => n + l.amount, 0))
    const parts = [...lines.map((l) => `${l.slotLabel} ${l.amount}%`), ...(other > 0 ? [`other sources ${other}%`] : [])]
    overCap.push({ type: r.type, overCap: r.overCap, lines, other, sentence: `${cap(r.type)} is ${r.overCap}% over the cap: ${parts.join(', ')}.` })
  }

  const focus = overCapFocus(overCap, swaps, resistances, analysis.recommendations?.recommendations)
  return { report, axis: { score: mean, grade: mean === null ? null : gradeFor(mean), graded: graded.length, total: report.slots.length }, swaps, overCap, focus }
}

/**
 * The resistance most over its cap (ties go to one with a swap to offer), with advice about that resistance only.
 * Null when nothing is over a known cap.
 */
export function overCapFocus(
  shares: readonly OverCapShare[],
  swaps: readonly StatSwap[],
  resistances: readonly ResistanceState[],
  /** The ranked findings: a recraft that takes the same line makes the card name that trade, not "keep it" (C2). */
  recrafts: readonly Pick<Recommendation, 'id' | 'resistanceChanges' | 'evidence'>[] = [],
): OverCapFocus | null {
  const swapFor = (type: OverCapShare['type']) => swaps.find((s) => s.kind === 'over-cap' && resistanceTypesOf(s.line.statId).includes(type)) ?? null
  const known = shares
    .map((sh) => ({ sh, r: resistances.find((r) => r.type === sh.type), swap: swapFor(sh.type) }))
    .filter((x): x is { sh: OverCapShare; r: ResistanceState & { max: number }; swap: StatSwap | null } => !!x.r && x.r.max !== null && x.sh.overCap > 0)
    .sort((a, b) => b.sh.overCap - a.sh.overCap || Number(!!b.swap) - Number(!!a.swap))
  const top = known[0]
  if (!top) return null
  const { sh, r, swap } = top
  const type = sh.type
  const cap = r.max
  const wasted = sh.overCap
  const over = `${cap1(type)} is ${wasted}% over its ${cap}% cap`
  const line = sh.lines[0]
  let advice: OverCapFocus['advice']
  // A line that has to stay isn't "wasted": the headline says only that the resistance is over the cap (C7).
  let headline = `${wasted}% wasted ${type} resistance`
  if (swap) {
    advice = { basic: swap.plain, pro: `${swap.sentence} ${over}; all ${swap.line.value}% of this line is spare, so ${type} stays capped.` }
  } else if (line && line.amount < line.value && recraftOf(recrafts, type, line.slotLabel)) {
    const short = line.value - line.amount
    const gain = recraftOf(recrafts, type, line.slotLabel)!
    advice = {
      basic: `Only ${line.amount} of the ${line.slotLabel} ${type} resistance line's ${line.value}% is spare. Recrafting it for ${gain} resistance, as the findings suggest, leaves ${type} ${short}% under the cap.`,
      pro: `${over}. The ${line.slotLabel} line gives ${line.value}%, so the recraft for ${gain} resistance trades it away and ${type} would sit ${short}% under the cap. Spare points are counted once across your items, biggest line first.`,
    }
  } else if (line && line.amount < line.value) {
    const short = line.value - line.amount
    headline = `${wasted}% over the ${type} resistance cap`
    advice = {
      basic: `Keep the ${line.slotLabel} ${type} resistance line. Only ${line.amount} of its ${line.value}% is spare, so taking it off would leave you ${short}% under the cap.`,
      pro: `${over}. The ${line.slotLabel} line gives ${line.value}%, so without it ${type} would sit ${short}% under the cap. Spare points are counted once across your items, biggest line first.`,
    }
  } else if (line) {
    advice = {
      basic: `The ${line.slotLabel} ${type} resistance line is all spare: it can become another stat and you stay capped.`,
      pro: `${over}. All ${line.value}% of the ${line.slotLabel} line is above it, but no affix the item can roll is a clear upgrade, so none is named.`,
    }
  } else {
    advice = {
      basic: `Nothing to change on your items: the spare ${type} resistance comes from your passive tree, jewels, charms or buffs.`,
      pro: `${over}, and none of it is on an item line.`,
    }
  }
  return { type, wasted, cap, swap, headline, advice }
}

export interface GearCard {
  headline: string
  /** Null when there is nothing to swap or trade away. */
  advice: OverCapFocus['advice'] | null
  /** The over-cap resistance, when the card leads with another item. Pro adds what to do about it. */
  also: OverCapFocus['advice'] | null
}

/**
 * What the Overview's gear card says. It leads with the first swap, which is the first gear step, so the card and the
 * steps never name two different items. A resistance over its cap elsewhere follows as a second line. With
 * neither, "No wasted lines" is said only when no slot reports one: a line can be wasted with nothing to swap it for.
 */
export function gearCard({ swaps, focus, report }: Pick<GearReview, 'swaps' | 'focus' | 'report'>): GearCard {
  const swap = swaps[0]
  if (focus && (!swap || focus.swap === swap)) return { headline: focus.headline, advice: focus.advice, also: null }
  if (!swap) return { headline: report.slots.some((s) => s.wasted.length > 0) ? 'No clearly better swap' : 'No wasted lines', advice: null, also: null }
  const types = resistanceTypesOf(swap.line.statId)
  const over = swap.kind === 'over-cap' && swap.line.wasted !== null
  const headline =
    over
      ? `${swap.line.wasted}% wasted ${types.length === 1 ? `${types[0]} ` : ''}resistance`
      : `A wasted line on the ${swap.slotLabel.toLowerCase()}`
  const better = swap.candidates[0]
  // The step below the cards has the whole sentence; the card keeps the item and what the line could be.
  const basic = better ? `${over ? `${swap.slotLabel}: it` : 'It'} could be ${better.text ?? better.modId}.` : swap.plain
  return { headline, advice: { basic, pro: swap.sentence }, also: focus && alsoOver(focus) }
}

/** The resistance a recraft finding gains by taking out `type` on `slotLabel`, or null when none does. */
function recraftOf(recrafts: readonly Pick<Recommendation, 'id' | 'resistanceChanges' | 'evidence'>[], type: string, slotLabel: string): string | null {
  for (const r of recrafts) {
    const changes = r.resistanceChanges as Record<string, number> | undefined
    if (!r.id.startsWith('gear-swap-') || !changes || !((changes[type] ?? 0) < 0)) continue
    if (!r.evidence.some((e) => e.kind === 'item' && e.slotLabel === slotLabel)) continue
    const gained = Object.entries(changes).find(([, v]) => v > 0)?.[0]
    if (gained) return gained
  }
  return null
}

function alsoOver({ type, wasted, advice }: OverCapFocus): OverCapFocus['advice'] {
  const basic = `${cap1(type)} resistance ${wasted}% over cap.`
  return { basic, pro: `${basic} ${advice.pro ?? advice.basic}` }
}

const cap1 = (s: string) => s[0]!.toUpperCase() + s.slice(1)

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1)
