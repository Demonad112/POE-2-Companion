import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { decodePobExport, PobDecodeError } from '../src/pob/export.js'
import { encodePobExport } from '../src/pob/item-edit.js'
import { migrateSnapshots, SNAPSHOT_SCHEMA } from '../src/progress/index.js'

// Random inputs, for the code whose mistakes can't be undone: saves exist only in players' browsers. The seed is fixed,
// so a run never differs from the last one. To search further, change it locally.
const RUNS = { seed: 20261229, numRuns: 500 }

const figure = fc.oneof(fc.integer(), fc.double({ noNaN: true, noDefaultInfinity: true }))
const orUnknown = fc.option(figure)
const row = fc.record(
  {
    at: fc.string(),
    updatedUtc: fc.option(fc.string()),
    key: fc.string({ minLength: 1 }),
    level: orUnknown,
    life: orUnknown,
    energyShield: orUnknown,
    ward: orUnknown,
    armour: orUnknown,
    evasion: orUnknown,
    pool: orUnknown,
    ehp: orUnknown,
    fire: orUnknown,
    cold: orUnknown,
    lightning: orUnknown,
    chaos: orUnknown,
    dps: orUnknown,
    weakestHit: orUnknown,
    passives: figure,
    schema: fc.integer({ min: 1, max: SNAPSHOT_SCHEMA + 2 }),
    addedLater: fc.jsonValue(),
  },
  { requiredKeys: ['at', 'updatedUtc', 'key', 'level', 'life', 'energyShield', 'ward', 'armour', 'evasion', 'pool', 'ehp', 'fire', 'cold', 'lightning', 'chaos', 'dps', 'weakestHit', 'passives'] },
)

describe('migrateSnapshots, on random saves', () => {
  it('never throws, and counts every row as kept or dropped', () => {
    fc.assert(fc.property(fc.array(fc.oneof(row, fc.jsonValue())), (rows) => {
      const { snapshots, dropped } = migrateSnapshots(rows)
      expect(snapshots.length + dropped).toBe(rows.length)
    }), RUNS)
    fc.assert(fc.property(fc.anything(), (raw) => void migrateSnapshots(raw)), RUNS)
  })

  it('keeps every readable row and all of its fields, and changes nothing the second time', () => {
    fc.assert(fc.property(fc.array(row), (rows) => {
      const once = migrateSnapshots(rows)
      expect(once.snapshots).toEqual(rows.map((r) => ({ ...r, schema: Math.max(r.schema ?? 1, SNAPSHOT_SCHEMA) })))
      expect(migrateSnapshots(once.snapshots)).toEqual({ snapshots: once.snapshots, dropped: 0, upgraded: 0 })
    }), RUNS)
  })

  it('hands back a row from a newer version as it is', () => {
    fc.assert(fc.property(row, fc.integer({ min: SNAPSHOT_SCHEMA + 1 }), (r, schema) => {
      const newer = { ...r, schema }
      expect(migrateSnapshots([newer]).snapshots[0]).toBe(newer)
    }), RUNS)
  })
})

describe('Path of Building codes, on random text', () => {
  it('a build comes back from its code unchanged', async () => {
    await fc.assert(fc.asyncProperty(fc.string({ unit: 'grapheme', maxLength: 2000 }), async (text) => {
      const xml = `<PathOfBuilding2>${text}</PathOfBuilding2>`
      expect(await decodePobExport(await encodePobExport(xml))).toBe(xml)
    }), RUNS)
  })

  it('anything else gives a PobDecodeError, never another error', async () => {
    const code = await encodePobExport(`<PathOfBuilding2>${'<Item id="1"/>'.repeat(50)}</PathOfBuilding2>`)
    const otherXml = await encodePobExport('<NotABuild/>')
    // Cut before the checksum at the end, so what is left can't be whole.
    const cutOrChanged = fc.tuple(fc.nat(code.length - 10), fc.string({ maxLength: 5 })).map(([at, text]) => code.slice(0, at) + text)
    await fc.assert(fc.asyncProperty(fc.oneof(fc.string(), fc.base64String(), cutOrChanged, fc.constant(otherXml)), async (text) => {
      const error = await decodePobExport(text).then(() => null, (e: unknown) => e)
      expect(error).toBeInstanceOf(PobDecodeError)
    }), RUNS)
  })
})
