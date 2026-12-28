import { describe, expect, it } from 'vitest'
import { BASE_CLASSES } from '@poe2/core'
import { SHAPES, sparkPoints } from '../src/lib/constellationShapes'

describe('constellation shapes', () => {
  it('has one figure per base class plus a fallback', () => {
    expect(Object.keys(SHAPES).sort()).toEqual([...BASE_CLASSES, 'generic'].sort())
  })

  for (const [name, shape] of Object.entries(SHAPES)) {
    describe(name, () => {
      const points = [...shape.stars, ...shape.extra]
      it('has valid line indices', () => {
        for (const [a, b] of shape.lines) {
          expect(points[a]).toBeDefined()
          expect(points[b]).toBeDefined()
        }
      })
      it('keeps stars apart so phone labels never collide', () => {
        for (let i = 0; i < 6; i++)
          for (let j = i + 1; j < 6; j++) {
            const dx = Math.abs(shape.stars[i]![0] - shape.stars[j]![0])
            const dy = Math.abs(shape.stars[i]![1] - shape.stars[j]![1])
            expect(dx >= 22 || dy >= 38, `${i}-${j}`).toBe(true)
          }
      })
      it('keeps stars inside the field', () => {
        for (const [x, y] of shape.stars) {
          expect(x).toBeGreaterThanOrEqual(0)
          expect(x).toBeLessThanOrEqual(100)
          expect(y).toBeGreaterThanOrEqual(0)
          expect(y).toBeLessThanOrEqual(100)
        }
      })
      it('ends every line at a star, inside the field (CHAR-20)', () => {
        for (let i = shape.stars.length; i < points.length; i++) {
          expect(shape.lines.filter((l) => l.includes(i)).length, `joint ${i}`).toBeGreaterThanOrEqual(2)
          expect(points[i]![1]).toBeLessThanOrEqual(100)
        }
      })
      it('places sparks clear of stars', () => {
        for (const [x, y] of sparkPoints(shape, 3))
          for (const [sx, sy] of shape.stars) expect(Math.abs(sx - x) >= 11 || Math.abs(sy - y) >= 24).toBe(true)
      })
    })
  }
})
