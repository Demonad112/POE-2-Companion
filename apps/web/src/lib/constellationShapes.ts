/**
 * The constellation figures: one original star-and-line drawing per base class, plus a fallback. Coordinates are
 * percentages of the field (x across, y down). `stars` follows core's `HEALTH_CHECK_IDS` order; `extra` points carry
 * no check and may trail below the field, behind the verdict text. `lines` index into `[...stars, ...extra]`.
 *
 * Duelist and Shadow (new in 1.0) have no drawing of their own yet and reuse the generic figure.
 *
 * Any two stars are at least 22 apart across or 38 apart down, so their labels never collide on a phone
 * (test/constellationShapes.test.ts).
 */

import type { BaseClass } from '@poe2/core'

export type Point = readonly [number, number]

export interface Shape {
  /** What the drawing shows. */
  name: string
  stars: readonly [Point, Point, Point, Point, Point, Point]
  extra: readonly Point[]
  lines: readonly (readonly [number, number])[]
}

const GENERIC: Shape = {
  name: 'zigzag',
  stars: [[8, 66], [28, 14], [44, 72], [60, 22], [78, 74], [92, 28]],
  extra: [],
  lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]],
}

export const SHAPES: Record<BaseClass | 'generic', Shape> = {
  ranger: {
    name: 'drawn bow',
    stars: [[8, 50], [36, 8], [62, 12], [70, 52], [94, 52], [38, 80]],
    extra: [],
    lines: [[1, 2], [2, 3], [3, 5], [1, 5], [0, 3], [3, 4]],
  },
  huntress: {
    name: 'spear',
    stars: [[8, 80], [32, 64], [56, 46], [64, 8], [94, 8], [84, 48]],
    extra: [[22, 112]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2], [1, 6]],
  },
  warrior: {
    name: 'maul',
    stars: [[18, 10], [82, 10], [82, 52], [18, 52], [50, 30], [50, 80]],
    extra: [[50, 128]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6]],
  },
  mercenary: {
    name: 'crossbow',
    stars: [[10, 12], [24, 52], [50, 28], [76, 52], [90, 12], [50, 80]],
    extra: [[50, 56], [50, 124]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 6], [6, 4], [2, 5], [5, 7]],
  },
  druid: {
    name: 'antlers',
    stars: [[10, 12], [38, 10], [26, 52], [50, 80], [74, 52], [90, 12]],
    extra: [[64, 8], [50, 122]],
    lines: [[3, 2], [2, 0], [2, 1], [3, 4], [4, 5], [4, 6], [3, 7]],
  },
  witch: {
    name: 'crescent',
    stars: [[76, 8], [44, 10], [18, 30], [12, 70], [40, 80], [74, 78]],
    extra: [[48, 28], [40, 48], [50, 64]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6], [6, 7], [7, 8], [8, 5]],
  },
  sorceress: {
    name: 'crystal',
    stars: [[12, 8], [20, 50], [50, 6], [80, 50], [88, 8], [50, 80]],
    extra: [[50, 118]],
    lines: [[2, 1], [1, 5], [5, 3], [3, 2], [2, 5], [0, 1], [4, 3], [5, 6]],
  },
  monk: {
    name: 'open ring',
    stars: [[34, 8], [66, 8], [88, 44], [66, 80], [34, 80], [12, 44]],
    extra: [[20, 22]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]],
  },
  generic: GENERIC,
  duelist: GENERIC,
  shadow: GENERIC,
}

/** Where up to `count` immunity sparks go: along the lines, clear of every star and its label. */
export function sparkPoints(shape: Shape, count: number): Point[] {
  const points = [...shape.stars, ...shape.extra]
  const out: Point[] = []
  for (const t of [0.5, 0.33, 0.67]) {
    for (const [a, b] of shape.lines) {
      if (out.length >= count) return out
      const x = points[a]![0] + (points[b]![0] - points[a]![0]) * t
      const y = points[a]![1] + (points[b]![1] - points[a]![1]) * t
      const clear = shape.stars.every(([sx, sy]) => Math.abs(sx - x) >= 11 || Math.abs(sy - y) >= 24)
      if (clear && y <= 96) out.push([x, y])
    }
  }
  return out
}
