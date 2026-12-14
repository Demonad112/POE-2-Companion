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

/** The league line the readiness list is written against. */
const NEXT_LINE = '1.0'

/**
 * Home's one patch story (A3): the hero names the live patch, and the readiness list says how the shipped data relates
 * to it, so no screen calls two patches current at once.
 *   before 1.0 is live    → "Getting ready for 1.0", running the live patch's data until the switch;
 *   live ahead of the data → "What works on 1.0 so far", the data still from the older patch;
 *   live and data agree   → "What works right now", no note.
 */
export function patchStory(live: string, data: string): { heroPatch: string; statusHeading: string; statusNote: string | null } {
  if (predatesLine(live, NEXT_LINE)) {
    return { heroPatch: live, statusHeading: `Getting ready for ${NEXT_LINE}`, statusNote: `This site runs on ${live} data until ${NEXT_LINE} launches.` }
  }
  if (predatesLine(data, live)) {
    return {
      heroPatch: live,
      statusHeading: `What works on ${lineLabel(live)} so far`,
      statusNote: `Game data is still from ${data} until the ${lineLabel(live)} update lands.`,
    }
  }
  return { heroPatch: live, statusHeading: 'What works right now', statusNote: null }
}
