/** Which builds or characters to offer first for a comparison: the same base class, then the nearest level. */

import { baseClassOf } from '../health/class.js'

export interface MatchTarget {
  /** An ascendancy or a base class; both resolve to the base class. */
  className: string | null
  level: number | null
}

/** `items`, closest to `mine` first. Unknown levels go last within their group; ties and a null `mine` keep the order given. */
export function closestFirst<T extends MatchTarget>(mine: MatchTarget | null, items: readonly T[]): T[] {
  if (!mine) return [...items]
  const base = baseClassOf(mine.className)
  const otherClass = (t: T): number => (base !== null && baseClassOf(t.className) === base ? 0 : 1)
  const gap = (t: T): number => (mine.level === null || t.level === null ? Number.MAX_SAFE_INTEGER : Math.abs(t.level - mine.level))
  return [...items].sort((x, y) => otherClass(x) - otherClass(y) || gap(x) - gap(y))
}
