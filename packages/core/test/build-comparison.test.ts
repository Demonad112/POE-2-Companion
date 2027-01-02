/**
 * B6 (A11, A12): your character beside a reference build. Missing is never zero, resistances compare as percentage
 * points on the effective value, and main-skill DPS is compared only when skill, source, engine and settings match.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { analyzeCharacter } from '../src/analyze.js'
import { buildComparison, comparisonVerdict, dpsConfigSignature, rankComparison, type ComparableAnalysis } from '../src/compare/build-comparison.js'
import { mainSkillDps } from '../src/dps/index.js'
import { pobToCharModel } from '../src/pob/to-model.js'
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
  settings: {},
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

const skill = (name: string, totalDps: number, provenance: 'pob-export' | 'pob-calc' | 'ninja' = 'pob-export') => ({ name, dps: totalDps, dotDps: 0, totalDps, provenance })

function analysis(over: {
  level?: number | null
  life?: number | null
  energyShield?: number | null
  armour?: number | null
  evasion?: number | null
  maxHit?: number | null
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
      energyShield: over.energyShield === undefined ? 1000 : over.energyShield,
      armour: over.armour === undefined ? 5000 : over.armour,
      evasion: over.evasion === undefined ? 200 : over.evasion,
      lowestMaximumHit: over.maxHit === undefined ? 6000 : over.maxHit,
      lowestMaximumHitType: 'physical',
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
    expect(rows.map((r) => r.metric)).toEqual([
      'level', 'maxHit', 'fire', 'cold', 'lightning', 'chaos', 'mainSkillDps',
      'life', 'energyShield', 'armour', 'evasion', 'spiritTotal', 'spiritUnreserved',
    ])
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

    const withSettings = (settings: Record<string, string>) => ({ pobConfig: config({ settings }) })

    it('compares equivalent settings and withholds armour 0 against 10,000, keeping both readings', () => {
      expect(dps(withSettings({ enemyArmour: '10000' }), withSettings({ enemyArmour: '10000' })).status).toBe('compared')
      const r = dps(withSettings({ enemyArmour: '0' }), withSettings({ enemyArmour: '10000' }))
      expect(r).toMatchObject({ status: 'notComparable', delta: null })
      expect(r.reason).toMatch(/different settings/)
      expect(r.personal.value).not.toBeNull()
      expect(r.reference.value).not.toBeNull()
    })

    it('withholds it when only one side records an enemy setting, an explicit zero included', () => {
      expect(dps(withSettings({ enemyEvasion: '0' }), withSettings({})).reason).toMatch(/only one side records/i)
      expect(dps(withSettings({}), withSettings({ customMods: '10% more Damage' })).reason).toMatch(/different settings/)
    })

    it('withholds it when a side’s settings are unknown', () => {
      expect(dps({}, { pobConfig: config({ settings: null }) }).reason).toMatch(/unknown for one side/)
    })

    it('withholds it across full commits of one version', () => {
      const engine = (pinCommit: string | null) => ({ engine: { pobVersion: '0.28.1', pinCommit } }) as never
      const a = { ...analysis(), ...(engine('a'.repeat(40)) as object) }
      const b = { ...analysis(), ...(engine('b'.repeat(40)) as object) }
      expect(by(buildComparison(a, b)).mainSkillDps.reason).toMatch(/Path of Building versions/)
      expect(by(buildComparison(a, { ...analysis(), ...(engine(null) as object) })).mainSkillDps.status).toBe('compared')
    })

    it('never leads with a DPS difference it withheld', () => {
      const rows = buildComparison(analysis({ pobConfig: config({ settings: { enemyArmour: '0' } }) }), analysis({ primary: skill('Spark', 900_000), pobConfig: config({ settings: { enemyArmour: '10000' } }) }))
      expect(comparisonVerdict(rows).metric).not.toBe('mainSkillDps')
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

describe('energy shield, armour, evasion and the largest hit (CHAR-1)', () => {
  it('lines them up, and never reads a missing one as zero', () => {
    const rows = by(buildComparison(analysis({ energyShield: 3779, maxHit: 5918 }), analysis({ energyShield: 0, armour: null, maxHit: 8405 })))
    expect(rows.energyShield).toMatchObject({ delta: -3779, status: 'compared' })
    expect(rows.armour).toMatchObject({ delta: null, status: 'missing' })
    expect(rows.maxHit).toMatchObject({ delta: 2487, status: 'compared' })
    expect(rows.maxHit.personal.context).toBe('physical')
  })

  it('treats a largest hit of 0 as not reported', () => {
    expect(by(buildComparison(analysis({ maxHit: 0 }), analysis())).maxHit.status).toBe('missing')
  })
})

describe('main skill DPS is the figure the rest of the page shows (CHAR-6)', () => {
  const dot = (dps: number, dotDps: number) => ({ ...skill('Spark', dps + dotDps), dps, dotDps })

  it('leaves damage over time out of a hit skill', () => {
    expect(by(buildComparison(analysis({ primary: dot(982_754, 2_350) }), analysis())).mainSkillDps.personal).toMatchObject({ value: 982_754, context: 'Spark' })
  })

  it('labels a skill that only deals damage over time, and does not compare it with hits', () => {
    const r = by(buildComparison(analysis({ primary: dot(0, 5_000) }), analysis())).mainSkillDps
    expect(r.personal).toMatchObject({ value: 5_000, context: 'Spark, damage over time' })
    expect(r).toMatchObject({ delta: null, status: 'notComparable' })
  })
})

describe('rows ranked by size of gap (CHAR-3)', () => {
  const order = (p: Parameters<typeof analysis>[0], r: Parameters<typeof analysis>[0]) => rankComparison(buildComparison(analysis(p), analysis(r))).map((x) => x.metric)

  it('puts what decides a fight before where it comes from, biggest gap first, even rows after', () => {
    const got = order({ maxHit: 6000, life: 3000 }, { maxHit: 9000, life: 3300, armour: 20_000, primary: skill('Spark', 1_000_000) })
    expect(got.slice(0, 2)).toEqual(['mainSkillDps', 'maxHit'])
    expect(got.slice(got.indexOf('armour'), got.indexOf('armour') + 2)).toEqual(['armour', 'life'])
    expect(got.indexOf('armour')).toBeGreaterThan(got.indexOf('chaos'))
    expect(got.at(-1)).toBe('level')
    expect(got).toHaveLength(13)
  })

  it('sizes a resistance gap by the damage you take, not by points', () => {
    // 75% to 60% is 60% more damage; -10% to 5% is 16% more, for the same 15 points.
    const rows = by(buildComparison(analysis({ resistances: [res('fire', 60), res('chaos', -10)] }), analysis({ resistances: [res('fire', 75), res('chaos', 5)] })))
    expect(rows.fire.gap).toBeCloseTo(0.375)
    expect(rows.chaos.gap).toBeCloseTo(0.136, 2)
  })

  it('counts a figure below zero against one above it as a full gap', () => {
    const rows = by(buildComparison(analysis(), analysis({ pobStats: { Spirit: 100, SpiritUnreserved: -30 } })))
    expect(rows.spiritUnreserved.gap).toBe(1)
  })

  it('puts rows with no difference to rank after the even ones', () => {
    const got = order({}, { maxHit: null, primary: skill('Arc', 1) })
    expect(got.slice(0, 6).sort()).toEqual(['chaos', 'cold', 'fire', 'lightning', 'mainSkillDps', 'maxHit'])
    expect(got.slice(4, 6).sort()).toEqual(['mainSkillDps', 'maxHit'])
  })
})

describe('bars on one scale per stat (CHAR-4)', () => {
  it('scales both sides to the larger one, and resistances to 100%', () => {
    const rows = by(buildComparison(analysis({ life: 1500 }), analysis({ life: 3000 })))
    expect(rows.life.bars).toEqual({ personal: 50, reference: 100 })
    expect(rows.fire.bars).toEqual({ personal: 75, reference: 75 })
  })

  it('draws none for a negative resistance and none at all without a comparable pair', () => {
    const rows = by(buildComparison(analysis({ life: null, resistances: [res('chaos', -10)] }), analysis({ primary: skill('Arc', 1) })))
    expect(rows.chaos.bars?.personal).toBe(0)
    expect(rows.life.bars).toBeNull()
    expect(rows.mainSkillDps.bars).toBeNull()
  })
})

describe('the opening sentence (CHAR-3)', () => {
  const say = (p: Parameters<typeof analysis>[0], r: Parameters<typeof analysis>[0]) => comparisonVerdict(buildComparison(analysis(p), analysis(r)))

  it('names the biggest gap', () => {
    expect(say({ maxHit: 5918 }, { maxHit: 8405 })).toEqual({ metric: 'maxHit', text: 'Biggest gap: largest hit survived. The build has 8,405, you have 5,918.', detail: null })
  })

  it('also names what the build leads on when the biggest gap is in your favour', () => {
    const v = say({ maxHit: 9000 }, { maxHit: 3000, resistances: [res('fire', 80, 80), res('cold', 75), res('lightning', 75), res('chaos', 20)] })
    expect(v.text).toBe('Biggest gap: largest hit survived. You have 9,000, the build has 3,000.')
    expect(v.detail).toBe('The build leads most on fire resistance: 80% against your 75%.')
  })

  it('says so when both are even or nothing can be compared', () => {
    expect(say({}, {}).text).toBe('Even on every figure both sides report.')
    const none = { level: null, life: null, energyShield: null, armour: null, evasion: null, maxHit: null, spirit: null, pobStats: {}, resistances: [], primary: null }
    expect(say(none, none)).toEqual({ metric: null, text: 'There is no figure both sides report.', detail: null })
  })
})

describe('Detonate Dead beside Shield Wall, the codes the Builds tab ships', () => {
  const load = async (name: string) => {
    const code = readFileSync(fileURLToPath(new URL(`pob2/poe2db-1-0/${name}.code.txt`, import.meta.url)), 'utf8').trim()
    return analyzeCharacter(await pobToCharModel(code), { source: 'pob-export' })
  }
  let mine: Awaited<ReturnType<typeof load>>
  let theirs: Awaited<ReturnType<typeof load>>
  beforeAll(async () => {
    mine = await load('oracle-detonate-dead-90')
    theirs = await load('smith-of-kitava-shield-wall-99')
  })

  it('shows the energy shield and the largest hit, and the DPS the Overview shows', () => {
    const rows = by(buildComparison(mine, theirs))
    expect(rows.energyShield.personal.value).toBe(3779)
    expect([rows.maxHit.personal.value, rows.maxHit.reference.value]).toEqual([5918, 8405])
    expect(rows.mainSkillDps.personal.value).toBe(mainSkillDps(mine.dps))
    expect(rankComparison(Object.values(rows))[0].metric).toBe(comparisonVerdict(Object.values(rows)).metric)
  })
})
