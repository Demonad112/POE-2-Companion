/** F2: the saved-characters file round-trips, adds without replacing, and never half-writes. */
import { describe, expect, it } from 'vitest'
import { MAX_SNAPSHOTS, type CharacterSnapshot } from '@poe2/core'
import { buildCharacterBackup, mergeRecent, mergeSnapshots, parseCharacterBackup } from '@/lib/characterBackup'
import { buildExport, parseImport } from '@/lib/progressTransfer'
import type { RecentCharacter } from '@/lib/recentCharacters'
import { defaultState } from '@/lib/storage'

const snapshot = (key: string, day: number): CharacterSnapshot => ({
  schema: 2,
  at: `2026-12-${String(day).padStart(2, '0')}T00:00:00.000Z`,
  updatedUtc: null,
  key,
  level: 90,
  life: 1000,
  energyShield: 0,
  ward: 0,
  armour: 0,
  evasion: 0,
  pool: 1000,
  ehp: null,
  fire: 75,
  cold: 61,
  lightning: 75,
  chaos: 0,
  dps: null,
  weakestHit: 5000,
  passives: 100,
})

const recent = (name: string, day: number): RecentCharacter => ({
  url: '',
  code: 'eNp-code',
  key: `pob-code/${name}`,
  name,
  className: 'Witch',
  level: 90,
  at: `2026-12-${String(day).padStart(2, '0')}T00:00:00.000Z`,
})

const data = { snapshots: [snapshot('pob-code/Bob', 1), snapshot('pob-code/Bob', 2)], recent: [recent('Bob', 2)] }
const file = JSON.stringify(buildCharacterBackup(data))

describe('character backup', () => {
  it('gives a clean browser the same saved characters and history', () => {
    const parsed = parseCharacterBackup(file)
    expect(parsed).toEqual({ ok: true, data })
    if (!parsed.ok) return
    expect(mergeSnapshots([], parsed.data.snapshots)).toEqual({ rows: data.snapshots, added: 2, full: 0 })
    expect(mergeRecent([], parsed.data.recent)).toEqual({ rows: data.recent, added: 1, full: 0 })
  })

  it('takes a profile link saved without its scheme, as the import box does', () => {
    const url = 'poe.ninja/poe2/profile/Account-1234/runes/character/Bob'
    const own = JSON.stringify(buildCharacterBackup({ snapshots: [], recent: [{ ...recent('Bob', 1), url }] }))
    expect(parseCharacterBackup(own).ok).toBe(true)
  })

  it('adds without replacing or removing what is here', () => {
    const own = [snapshot('pob-code/Bob', 2)]
    expect(mergeSnapshots(own, data.snapshots).rows.map((s) => s.at.slice(8, 10))).toEqual(['01', '02'])
    expect(mergeSnapshots(data.snapshots, data.snapshots).rows).toBe(data.snapshots)
    const mine = [recent('Bob', 9), recent('A', 8), recent('B', 7), recent('C', 6), recent('D', 5)]
    expect(mergeRecent(mine, [recent('Bob', 20), recent('New', 20)])).toEqual({ rows: mine, added: 0, full: 1 })
  })

  it('keeps the history limit and counts what did not fit', () => {
    const own = Array.from({ length: MAX_SNAPSHOTS }, (_, i) => snapshot('k/n', i + 1))
    expect(mergeSnapshots(own, [snapshot('k/n', 28)])).toMatchObject({ added: 0, full: 1 })
  })

  it.each([
    ['not JSON', 'nope'],
    ['a progress export', JSON.stringify(buildExport(defaultState()))],
    ['a damaged history row', JSON.stringify(buildCharacterBackup({ snapshots: [{ key: 'x' } as CharacterSnapshot], recent: [] }))],
    ['a script link', JSON.stringify(buildCharacterBackup({ snapshots: [], recent: [{ ...recent('Bob', 1), url: 'javascript:alert(1)' }] }))],
  ])('rejects %s whole', (_, text) => {
    expect(parseCharacterBackup(text).ok).toBe(false)
  })

  it('is not accepted as progress, whose own export is unchanged', () => {
    expect(parseImport(file).ok).toBe(false)
    expect(Object.keys(buildExport(defaultState())).sort()).toEqual(['app', 'data', 'exportedAt', 'version'])
  })
})
