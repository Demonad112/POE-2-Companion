/**
 * Patch comparison for hand-written content. A row's `asOfPatch` ("0.5.4b") is compared with the live patch by league
 * line (major.minor) only: hotfixes and point patches inside one line rarely invalidate a guide, while a new line
 * (0.5 → 1.0) rebuilds trees, bosses and the Atlas.
 */

/** "0.5.4b" → [0, 5]; null when it does not start with two numbers. */
export function patchLine(patch: string): [number, number] | null {
  const m = /^\s*(\d+)\.(\d+)/.exec(patch)
  return m ? [Number(m[1]), Number(m[2])] : null
}

/** True when `asOf` is from an earlier league line than `live`. Unparseable input is never called stale. */
export function predatesLine(asOf: string, live: string): boolean {
  const a = patchLine(asOf)
  const l = patchLine(live)
  if (!a || !l) return false
  return a[0] < l[0] || (a[0] === l[0] && a[1] < l[1])
}

/** "0.5.4b" → "0.5", for labels. */
export function lineLabel(patch: string): string {
  const p = patchLine(patch)
  return p ? `${p[0]}.${p[1]}` : patch
}

/** Compare league, point, letter and hotfix revisions in that order. */
export function comparePatch(a: string, b: string): number {
  const key = (patch: string) => {
    const m = /^(\d+)\.(\d+)(?:\.(\d+)([a-z])?)?(?:\s+hotfix(?:\s+(\d+))?)?/i.exec(patch.trim())
    return m
      ? [Number(m[1]), Number(m[2]), Number(m[3] ?? 0), m[4]?.toLowerCase().charCodeAt(0) ?? 0, Number(m[5] ?? (/hotfix/i.test(m[0]) ? 1 : 0))]
      : [0, 0, 0, 0, 0]
  }
  const left = key(a)
  const right = key(b)
  for (let i = 0; i < left.length; i++) {
    const difference = left[i] - right[i]
    if (difference !== 0) return difference
  }
  return 0
}

/**
 * The newest `asOfPatch` among rows, so a label like "Ranked by the 0.5.5 tier list" comes from the rows themselves and
 * can't drift from them. Unparseable patches ("0.5.x" counts as 0.5) still sort; null for no rows.
 */
export function newestPatch(rows: readonly { source: { asOfPatch: string } }[]): string | null {
  let best: string | null = null
  for (const r of rows) if (best === null || comparePatch(r.source.asOfPatch, best) > 0) best = r.source.asOfPatch
  return best
}

/** The league line the readiness list is written against. */
const NEXT_LINE = '1.0'

/**
 * Home's one patch story (A3): the hero names the live patch, and the readiness list says how the shipped data relates
 * to it, so no screen calls two patches current at once.
 *   before 1.0 is live    → "Getting ready for 1.0", running the live patch's data until the switch;
 *   live ahead of the data → "What works on 1.0 so far", the data still from the older patch;
 *   live and data agree   → "What works right now", no note.
 */
export interface PatchStory {
  heroPatch: string
  /** The Home hero's one line. It claims no more than the readiness list below it. */
  lede: string
  statusHeading: string
  statusNote: string | null
}

const LEDE_TAIL = 'what to do next and why, in a line or two.'

/**
 * `guidesPatch` is the patch the hand-written guides were last sourced on (the farm rows' newest `asOfPatch`). When it
 * predates the live line, the readiness list shows those guides as references, so the lede says so too (B1).
 */
export function patchStory(live: string, data: string, guidesPatch: string | null = null): PatchStory {
  if (predatesLine(live, NEXT_LINE)) {
    return {
      heroPatch: live,
      lede: `Your ${live} endgame guide: ${LEDE_TAIL}`,
      statusHeading: `Getting ready for ${NEXT_LINE}`,
      statusNote: `This site runs on ${live} data until ${NEXT_LINE} launches.`,
    }
  }
  if (predatesLine(data, live)) {
    return {
      heroPatch: live,
      lede: `Your ${live} endgame guide, on ${data} data for now: what to do next and why.`,
      statusHeading: `What works on ${lineLabel(live)} so far`,
      statusNote: `Game data is still from ${data} until the ${lineLabel(live)} update lands.`,
    }
  }
  const lede =
    guidesPatch && predatesLine(guidesPatch, live)
      ? `Your ${live} endgame guide: what to do next and why. Some guides are still ${lineLabel(guidesPatch)} references.`
      : `Your ${live} endgame guide: ${LEDE_TAIL}`
  return { heroPatch: live, lede, statusHeading: 'What works right now', statusNote: null }
}

/** The Farming Dashboard card's line on Home: names the live line only when the ranks were sourced on it (B1). */
export function farmCardDesc(tierPatch: string | null, live: string): string {
  if (tierPatch && predatesLine(tierPatch, live)) return `What to farm and what each boss needs. Ranks are from ${lineLabel(tierPatch)}.`
  return `What to farm in ${lineLabel(live)}, and what each boss needs.`
}
