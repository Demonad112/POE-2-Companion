/**
 * C1, the Damage tab's primary-skill lead: the damage split in plain words and how fast the hardest graded rare dies.
 * Pure text from the split and the damage axis; the web app renders it and adds no wording of its own.
 */

import type { DamageSplit } from './index.js'
import type { DamageType } from '../model/types.js'
import type { DamageAxis } from '../score/damage-axis.js'

/** The fixed order the split bar draws its segments in. */
export const SPLIT_ORDER: readonly DamageType[] = ['physical', 'fire', 'cold', 'lightning', 'chaos']

/** A segment narrower than this gets no name on the bar; the line under the bar names it instead. */
export const SPLIT_MINOR_BELOW = 10

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const pct = (n: number) => `${Number.isInteger(n) ? n : Number(n.toFixed(1))}%`
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

export interface SplitLead {
  /** One sentence on the main types ("Mostly lightning, with a heavy cold share."). Null when the split is empty. */
  lead: string | null
  /** One sentence naming the small types the bar leaves unnamed ("Physical and fire are 5% each."). Null when none. */
  minor: string | null
}

/** The split in plain words, read from the largest two types and the small ones. */
export function splitLead(split: readonly DamageSplit[]): SplitLead {
  const sorted = [...split].filter((s) => s.percent > 0).sort((a, b) => b.percent - a.percent)
  const [first, second] = sorted
  if (!first) return { lead: null, minor: null }
  let lead: string
  if (first.percent >= 95 || !second) lead = `All ${first.type}.`
  else {
    const head = first.percent >= 50 ? `Mostly ${first.type}` : `Mainly ${first.type}`
    const tail = second.percent >= 25 ? `, with a heavy ${second.type} share` : second.percent >= SPLIT_MINOR_BELOW ? `, with some ${second.type}` : ''
    lead = `${head}${tail}.`
  }
  const small = sorted.filter((s) => s.percent < SPLIT_MINOR_BELOW && s !== first).sort((a, b) => SPLIT_ORDER.indexOf(a.type) - SPLIT_ORDER.indexOf(b.type))
  let minor: string | null = null
  if (small.length === 1) minor = `${cap(small[0]!.type)} is ${pct(small[0]!.percent)}.`
  else if (small.length > 1) {
    const same = small.every((s) => Math.round(s.percent) === Math.round(small[0]!.percent))
    minor = same
      ? `${cap(list(small.map((s) => s.type)))} are ${Math.round(small[0]!.percent)}% each.`
      : `${cap(list(small.map((s) => `${s.type} ${pct(s.percent)}`)))}.`
  }
  return { lead, minor }
}

/** How fast the hardest graded tier's base rare dies at the main skill's DPS ("A tier 16 rare dies in 0.2 s."). */
export function killLine(damage: Pick<DamageAxis, 'rows'> | null): string | null {
  if (!damage?.rows.length) return null
  const hardest = damage.rows.reduce((a, b) => (b.score < a.score ? b : a))
  const t = hardest.ttk
  const secs = t < 0.1 ? 'under 0.1' : t < 10 ? t.toFixed(1) : Math.round(t).toLocaleString('en-US')
  return `A tier ${hardest.tier} rare dies in ${secs} s.`
}
