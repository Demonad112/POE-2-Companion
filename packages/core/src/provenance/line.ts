/**
 * League lines (major.minor) of a character and of the shipped data. A new line (0.5 → 1.0) can rewrite core mechanics
 * such as crit, so advice derived from the data's arithmetic is withheld for a character on a newer line than the data.
 * Point patches inside one line are treated as the same line.
 */

/** `PassiveTree-1.0`, `1_0`, `1.0.0`, `0.5.5@7d6f530` → `[major, minor]`; null when no version is found. */
export function leagueLineOf(version: string | null | undefined): [number, number] | null {
  const m = /(\d+)[._](\d+)/.exec((version ?? '').split('@')[0]!)
  return m ? [Number(m[1]), Number(m[2])] : null
}

/** The character's declared line and the data's, when the character's is newer. */
export interface NewerLine {
  /** e.g. `1.0`. */
  character: string
  /** e.g. `0.5`. */
  data: string
}

/** Non-null only when both lines parse and the character's is strictly newer. Unknown never gates anything. */
export function newerLineThanData(declared: string | null | undefined, data: string | null | undefined): NewerLine | null {
  const c = leagueLineOf(declared)
  const d = leagueLineOf(data)
  if (!c || !d) return null
  const newer = c[0] > d[0] || (c[0] === d[0] && c[1] > d[1])
  return newer ? { character: `${c[0]}.${c[1]}`, data: `${d[0]}.${d[1]}` } : null
}
