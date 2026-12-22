/** Health checks: the constellation's stars. */

import { describe, expect, it } from 'vitest'
import { baseClassOf } from '../src/health/class.js'
import { fixedChecks, healthChecks, importMark, provenImmunities, type HealthInput } from '../src/health/index.js'
import type { DefenceAxis } from '../src/score/defence-axis.js'
import type { DamageAxis } from '../src/score/damage-axis.js'
import { NO_KEYSTONE_EFFECTS } from '../src/keystones/index.js'
import type { Grade } from '../src/gear/grade.js'

const res = (type: 'fire' | 'cold' | 'lightning' | 'chaos', value: number | null, max: number | null = 75) => ({
  type,
  value,
  max,
  overCap: value === null || max === null ? null : Math.max(0, value - max),
  underCap: value === null || max === null ? null : Math.max(0, max - value),
  capped: value === null || max === null ? null : value >= max,
})
const hit = (type: 'physical' | 'chaos', value: number) => ({ type, value, isLowest: false, ratioToHighest: 1 })

const point = (grade: Grade) => ({ grade, range: null, letter: grade, tips: [] }) as unknown as DefenceAxis
const range = (worst: Grade, best: Grade) =>
  ({ grade: null, range: { min: 0, max: 1, worst, best }, letter: `${worst}–${best}`, tips: [] }) as unknown as DefenceAxis

function input(over: {
  defence?: DefenceAxis
  damage?: Grade | null
  resistances?: ReturnType<typeof res>[]
  maxHits?: ReturnType<typeof hit>[]
  keystones?: Partial<typeof NO_KEYSTONE_EFFECTS>
} = {}): HealthInput {
  const damage = over.damage === undefined ? 'A' : over.damage
  return {
    analysis: {
      defense: {
        maxHits: over.maxHits ?? [hit('physical', 9000), hit('chaos', 4000)],
        resistances: over.resistances ?? [res('fire', 75), res('cold', 75), res('lightning', 75), res('chaos', 75)],
      },
      keystones: { ...NO_KEYSTONE_EFFECTS, ...over.keystones },
    } as HealthInput['analysis'],
    defence: over.defence ?? point('A'),
    damage: damage === null ? null : ({ grade: damage, letter: damage, dps: 1000, sentence: 'x' } as DamageAxis),
  }
}

const status = (i: HealthInput, id: string) => healthChecks(i).find((c) => c.id === id)!.status

describe('healthChecks', () => {
  it('blames the data, not the code, when the damage data could not be loaded', () => {
    const damage = healthChecks({ ...input({ damage: null }), damageDataFailed: true }).find((c) => c.id === 'damage')!
    expect(damage).toMatchObject({ status: 'unknown', problem: 'Not graded: the monster data did not load.', nextStep: null })
  })

  it('returns the six checks in order', () => {
    expect(healthChecks(input()).map((c) => c.id)).toEqual(['fire', 'cold', 'lightning', 'chaos', 'largest-hit', 'damage'])
  })

  it('judges a resistance by its cap, and leaves an unreported one unknown', () => {
    const i = input({ resistances: [res('fire', 75), res('cold', 40), res('lightning', null), res('chaos', 80)] })
    const checks = healthChecks(i)
    expect(checks.slice(0, 4).map((c) => c.status)).toEqual(['fine', 'needs-work', 'unknown', 'fine'])
    expect(checks[1]).toMatchObject({ value: '40% of 75%', nextStep: 'Add 35% cold resistance from gear or the passive tree.' })
    expect(checks[2]!.value).toBeNull()
  })

  it('counts chaos immunity as fine, and takes the largest hit from the other types', () => {
    const checks = healthChecks(input({ resistances: [res('chaos', -60)], keystones: { chaosImmune: true } }))
    expect(checks[3]).toMatchObject({ status: 'fine', value: 'Immune' })
    expect(checks[4]!.value).toBe('9,000 (physical)')
  })

  it('makes largest hit follow the defence grade, unknown when the range straddles B and C', () => {
    const of = (defence: DefenceAxis) => status(input({ defence }), 'largest-hit')
    expect([of(point('S')), of(point('A')), of(point('B')), of(point('C')), of(point('D'))]).toEqual([
      'fine', 'fine', 'fine', 'needs-work', 'needs-work',
    ])
    expect([of(range('B', 'A')), of(range('D', 'C')), of(range('C', 'B'))]).toEqual(['fine', 'needs-work', 'unknown'])
  })

  it('does not call a low grade needs-work while a resistance that could raise it is unreported', () => {
    const resistances = [res('fire', null), res('cold', 75), res('lightning', 75), res('chaos', 75)]
    expect(status(input({ defence: point('C'), resistances }), 'largest-hit')).toBe('unknown')
    expect(status(input({ defence: point('B'), resistances }), 'largest-hit')).toBe('fine')
  })

  it('shows no hit value when the pool is understated', () => {
    const c = healthChecks(input({ keystones: { poolUnderstated: true } }))[4]!
    expect(c.value).toBeNull()
  })

  it('makes damage follow the damage grade, and unknown without one', () => {
    expect([status(input({ damage: 'B' }), 'damage'), status(input({ damage: 'C' }), 'damage'), status(input({ damage: null }), 'damage')]).toEqual([
      'fine', 'needs-work', 'unknown',
    ])
  })
})

describe('provenImmunities', () => {
  const items = [{ slotLabel: 'Ring', name: 'Loop', mods: ['Cannot be Frozen'], active: true }]
  const ailments = [{ ailment: 'shock', status: 'immune', sources: [{ slotLabel: 'Passive tree', itemName: 'Node', line: 'x' }] }]
  const of = (status: 'current' | 'stale') =>
    provenImmunities({ items, ailments, treeCheck: { status } } as unknown as Parameters<typeof provenImmunities>[0])

  it('trusts tree lines only when the tree data matches the character', () => {
    expect(of('current')).toEqual([{ ailment: 'shock', sources: ['Node'] }])
    expect(of('stale')).toEqual([{ ailment: 'freeze', sources: ['Loop'] }])
  })
})

describe('fixedChecks', () => {
  const c = (s: 'fine' | 'needs-work' | 'unknown') => [{ id: 'fire' as const, status: s }]

  it('reports a check a new import fixed, once', () => {
    const first = fixedChecks(null, c('needs-work'), 'a')
    expect(first.fixed).toEqual([])
    const second = fixedChecks(first.record, c('fine'), 'b')
    expect(second.fixed).toEqual(['fire'])
    expect(fixedChecks(second.record, c('fine'), 'b').fixed).toEqual([])
  })

  it('needs a new import, and an unknown answer keeps what was last known', () => {
    const first = fixedChecks(null, c('needs-work'), 'a')
    expect(fixedChecks(first.record, c('fine'), 'a').fixed).toEqual([])
    const unknown = fixedChecks(first.record, c('unknown'), 'b')
    expect(unknown.record.known.fire).toBe('needs-work')
    expect(fixedChecks(unknown.record, c('fine'), 'c').fixed).toEqual(['fire'])
  })

  it('marks an import by its figures', () => {
    const of = (fire: number) => importMark({ identity: { updatedUtc: null }, model: { defensiveStats: { fireResistance: fire } } } as never)
    expect(of(40)).toBe(of(40))
    expect(of(40)).not.toBe(of(75))
  })
})

describe('baseClassOf', () => {
  it('reads an ascendancy or a base class name, and nothing else', () => {
    expect([baseClassOf('Deadeye'), baseClassOf('Huntress'), baseClassOf('Abyssal Lich'), baseClassOf('Ninja'), baseClassOf(null)]).toEqual([
      'ranger', 'huntress', 'witch', null, null,
    ])
  })
})
