import { describe, expect, it } from 'vitest'
import { SHAPES, sparkPoints } from '../src/lib/constellationShapes'

describe('constellation shapes', () => {
  it.each(Object.entries(SHAPES))('%s keeps its stars apart and its lines on real points', (_, shape) => {
    for (const [i, [x, y]] of shape.stars.entries()) {
      expect(x >= 8 && x <= 94 && y >= 8 && y <= 80).toBe(true)
      for (const [ox, oy] of shape.stars.slice(i + 1)) expect(Math.abs(ox - x) >= 22 || Math.abs(oy - y) >= 38).toBe(true)
    }
    const points = shape.stars.length + shape.extra.length
    expect(shape.lines.flat().every((n) => n >= 0 && n < points)).toBe(true)
  })

  it.each(Object.entries(SHAPES))('%s has room for every immunity spark', (_, shape) => {
    expect(sparkPoints(shape, 7)).toHaveLength(7)
  })
})
