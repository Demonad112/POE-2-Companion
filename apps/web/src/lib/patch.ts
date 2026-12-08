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
