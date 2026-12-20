/**
 * B6 (A11, A12): your character beside a reference build. Missing is never zero, resistances compare as percentage
 * points on the effective value, and main-skill DPS is compared only when skill, source, engine and settings match.
 */
import { describe, expect, it } from 'vitest'
import { buildComparison, dpsConfigSignature, type ComparableAnalysis } from '../src/compare/build-comparison.js'
import type { PobConfig } from '../src/pob/config.js'

const config = (over: Partial<PobConfig> = {}): PobConfig => ({
  inputCount: 3,
  versusBoss: true,
  bossSetting: 'enemyIsBoss',
  boss: 'Pinnacle',
  bossSaved: true,
  buffMode: 'effective',
  conditionals: [],
  unlabelledConditionals: [],
  multipliers: [],
  ...over,
})

const res = (type: 'fire' | 'cold' | 'lightning' | 'chaos', value: number | null, max: number | null = 75, overCap: number | null = 0) => ({
  type,
  value,
  max,
  overCap: value === null ? null : overCap,
  underCap: value === null || max === null ? null : Math.max(0, max - value),
  capped: value === null || max === null ? null : value >= max,
})

const skill = (name: string, totalDps: number, provenance: 'pob-export' | 'pob-calc' | 'ninja' = 'pob-export') => ({ name, totalDps, provenance })

function analysis(over: {
  level?: number | null
  life?: number | null
  spirit?: number | null
  pobStats?: Record<string, number> | null
  resistances?: ReturnType<typeof res>[]
  primary?: ReturnType<typeof skill> | null
  pobConfig?: PobConfig | null
  pobVersion?: string | null
  source?: 'poe.ninja' | 'pob-export'
} = {}): ComparableAnalysis {
  return {
    identity: { name: '', account: '', league: '', level: over.level === undefined ? 90 : over.level, className: null, updatedUtc: null },
    source: over.source ?? 'pob-export',
    defense: {
      life: over.life === undefined ? 3000 : over.life,
      spirit: over.spirit === undefined ? 100 : over.spirit,
      resistances: over.resistances ?? [res('fire', 75), res('cold', 75), res('lightning', 75), res('chaos', 20)],
    },
    dps: { primary: over.primary === undefined ? skill('Spark', 100_000) : over.primary },
    pobStats: over.pobStats === undefined ? { Spirit: 100, SpiritUnreserved: 30 } : over.pobStats,
    pobConfig: over.pobConfig === undefined ? config() : over.pobConfig,
    engine: over.pobVersion ? { pobVersion: over.pobVersion } : null,
  } as unknown as ComparableAnalysis
}

const by = (rows: ReturnType<typeof buildComparison>) => Object.fromEntries(rows.map((r) => [r.metric, r]))

describe('buildComparison', () => {
  it('gives every row in a fixed order with reference minus personal', () => {
    const rows = buildComparison(analysis(), analysis({ life: 3500 }))
    expect(rows.map((r) => r.metric)).toEqual(['level', 'life', 'spiritTotal', 'spiritUnreserved', 'fire', 'cold', 'lightning', 'chaos', 'mainSkillDps'])
    expect(by(rows).life).toMatchObject({ delta: 500, status: 'compared', unit: 'flat' })
  })

  it('treats level as context, not an upgrade', () => {
    const r = by(buildComparison(analysis({ level: 80 }), analysis({ level: 95 }))).level
    expect(r).toMatchObject({ delta: 15, status: 'context', reason: 'Context, not an upgrade.' })
  })

  it('keeps a reported zero and never turns a missing figure into zero (A12)', () => {
    const rows = by(buildComparison(analysis({ life: 0 }), analysis({ life: null })))
    expect(rows.life.personal).toMatchObject({ value: 0, availability: 'available' })
    expect(rows.life.reference).toMatchObject({ value: null, availability: 'unavailable', provenance: null })
    expect(rows.life).toMatchObject({ delta: null, status: 'missing' })

    const zeroBoth = by(buildComparison(analysis({ life: 0 }), analysis({ life: 0 }))).life
    expect(zeroBoth).toMatchObject({ delta: 0, status: 'compared' })
  })

  it('separates total and unreserved Spirit and calls the split unsupported without an export', () => {
    const rows = by(buildComparison(analysis(), analysis({ pobStats: null, spirit: 60, source: 'poe.ninja' })))
    expect(rows.spiritTotal).toMatchObject({ delta: -40, status: 'compared' })
    expect(rows.spiritTotal.reference.provenance).toBe('ninja')
    expect(rows.spiritUnreserved.reference.availability).toBe('unsupported')
    expect(rows.spiritUnreserved).toMatchObject({ status: 'missing', delta: null })

    const noKey = by(buildComparison(analysis(), analysis({ pobStats: { Spirit: 80 } }))).spiritUnreserved
    expect(noKey.reference.availability).toBe('unavailable')
  })

  it('compares resistances in percentage points on the effective value and shows uncapped as context (A11)', () => {
    const mine = analysis({ resistances: [res('fire', 60), res('cold', 75, 75, 17), res('lightning', 75), res('chaos', -10)] })
    const theirs = analysis({ resistances: [res('fire', 75, 75, 40), res('cold', 75), res('lightning', 78, 78), res('chaos', 0)] })
    const rows = by(buildComparison(mine, theirs))
    expect(rows.fire).toMatchObject({ delta: 15, status: 'compared', unit: 'percent' })
    expect(rows.fire.reference.context).toBe('115% uncapped')
    // Over-cap points do not count: both apply 75%.
    expect(rows.cold).toMatchObject({ delta: 0, status: 'compared' })
    expect(rows.cold.personal.context).toBe('92% uncapped')
    expect(rows.lightning).toMatchObject({ delta: 3, reason: 'Maximum differs (75% vs 78%).' })
    expect(rows.chaos.delta).toBe(10)
  })

  it('marks a resistance the payload never reported as missing', () => {
    const rows = by(buildComparison(analysis({ resistances: [res('fire', null)] }), analysis()))
    expect(rows.fire).toMatchObject({ status: 'missing', delta: null })
    expect(rows.cold.personal.availability).toBe('unavailable')
  })

  describe('main skill DPS', () => {
    const dps = (p: Parameters<typeof analysis>[0], r: Parameters<typeof analysis>[0]) => by(buildComparison(analysis(p), analysis(r))).mainSkillDps

    it('compares when skill, source and settings match', () => {
      expect(dps({}, { primary: skill('Spark', 150_000) })).toMatchObject({ delta: 50_000, status: 'compared' })
    })

    it('shows both values but withholds the difference for different skills', () => {
      const r = dps({}, { primary: skill('Arc', 150_000) })
      expect(r).toMatchObject({ delta: null, status: 'notComparable' })
      expect(r.personal).toMatchObject({ value: 100_000, context: 'Spark' })
      expect(r.reference).toMatchObject({ value: 150_000, context: 'Arc' })
      expect(r.reason).toMatch(/Different main skills/)
    })

    it('withholds it for different enemy, buff or condition settings, in any order', () => {
      expect(dps({}, { pobConfig: config({ boss: 'Uber' }) }).status).toBe('notComparable')
      expect(dps({}, { pobConfig: config({ buffMode: 'unbuffed' }) }).status).toBe('notComparable')
      expect(dps({ pobConfig: config({ conditionals: ['a', 'b'] }) }, { pobConfig: config({ conditionals: ['b', 'a'] }) }).status).toBe('compared')
      expect(dps({}, { pobConfig: config({ multipliers: [{ name: 'Enemies', value: 3 }] }) }).reason).toMatch(/different settings/)
    })

    it('withholds it when either side has no settings signature', () => {
      expect(dps({}, { pobConfig: null }).reason).toMatch(/unknown for one side/)
      expect(dpsConfigSignature(undefined)).toBeNull()
    })

    it('withholds it across sources and engine versions', () => {
      expect(dps({}, { primary: skill('Spark', 1, 'pob-calc') }).reason).toMatch(/different sources/)
      expect(dps({ pobVersion: '0.25.0' }, { pobVersion: '0.26.0' }).reason).toMatch(/Path of Building versions/)
      expect(dps({ pobVersion: '0.25.0' }, {}).status).toBe('compared')
    })

    it('is missing, not zero, when a side has no hit skill', () => {
      const r = dps({ primary: null }, {})
      expect(r.personal).toMatchObject({ value: null, availability: 'unavailable' })
      expect(r.status).toBe('missing')
    })
  })

  it('does not change either analysis', () => {
    const a = analysis()
    const b = analysis({ life: 1 })
    const before = JSON.stringify([a, b])
    buildComparison(a, b)
    expect(JSON.stringify([a, b])).toBe(before)
  })
})
