import { describe, expect, it } from 'vitest'
import { closestFirst } from '../src/index.js'

const b = (id: string, className: string | null, level: number | null) => ({ id, className, level })
const ids = (rows: { id: string }[]) => rows.map((r) => r.id)

describe('closestFirst', () => {
  const list = [b('trap', 'Shadow', 22), b('dd', 'Oracle', 90), b('ed', 'Lich', 96), b('sw', 'Smith of Kitava', 99)]

  it('puts the same base class first, then the nearest level', () => {
    expect(ids(closestFirst({ className: 'Infernalist', level: 70 }, list))).toEqual(['ed', 'dd', 'sw', 'trap'])
    expect(ids(closestFirst({ className: 'Warrior', level: 20 }, list))).toEqual(['sw', 'trap', 'dd', 'ed'])
  })
  it('puts an unknown level last within its class, and keeps ties in order', () => {
    const rows = [b('x', 'Lich', null), b('y', 'Lich', 80), b('z', 'Witch', 60)]
    expect(ids(closestFirst({ className: 'Witch', level: 70 }, rows))).toEqual(['y', 'z', 'x'])
  })
  it('goes by level alone when the class is unknown on either side', () => {
    expect(ids(closestFirst({ className: null, level: 91 }, list))).toEqual(['dd', 'ed', 'sw', 'trap'])
    expect(ids(closestFirst({ className: 'New Class', level: 91 }, [b('n', null, 1), b('m', null, 91)]))).toEqual(['m', 'n'])
  })
  it('keeps the given order with no character, and never changes the input', () => {
    const before = [...list]
    expect(ids(closestFirst(null, list))).toEqual(ids(list))
    closestFirst({ className: 'Warrior', level: 99 }, list)
    expect(list).toEqual(before)
  })
})
