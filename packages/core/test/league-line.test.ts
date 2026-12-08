/**
 * 0.4: a character on a newer league line than the shipped data (1.0 on 0.5) is named, and crit advice is withheld.
 * Point patches and unknown versions never gate anything.
 */
import { describe, expect, it } from 'vitest'
import { leagueLineOf, newerLineThanData } from '../src/provenance/line.js'
import { analyzeCharacter } from '../src/analyze.js'
import { mainWithReferenceDefence } from './helpers/main-build.js'

const DATA = { dataRevision: '0.5.5@7d6f530', gameVersion: '0.5.5', extractedAt: '2026-07-28', source: 'test' }

describe('leagueLineOf', () => {
  it('reads tree names, PoB tree versions and game versions', () => {
    expect(leagueLineOf('PassiveTree-1.0')).toEqual([1, 0])
    expect(leagueLineOf('0_5')).toEqual([0, 5])
    expect(leagueLineOf('0.5.5')).toEqual([0, 5])
    expect(leagueLineOf('PassiveTree-0.5@1_9abc')).toEqual([0, 5])
  })

  it('is null for missing or versionless input', () => {
    expect(leagueLineOf(undefined)).toBeNull()
    expect(leagueLineOf('')).toBeNull()
    expect(leagueLineOf('PassiveTree')).toBeNull()
  })
})

describe('newerLineThanData', () => {
  it('names both lines when the character is newer', () => {
    expect(newerLineThanData('PassiveTree-1.0', '0.5.5')).toEqual({ character: '1.0', data: '0.5' })
    expect(newerLineThanData('0_6', 'PassiveTree-0.5@7d6f530')).toEqual({ character: '0.6', data: '0.5' })
  })

  it('is null for the same line, an older character or unknown input', () => {
    expect(newerLineThanData('PassiveTree-0.5', '0.5.5')).toBeNull()
    expect(newerLineThanData('PassiveTree-0.4', '0.5.5')).toBeNull()
    expect(newerLineThanData('PassiveTree-0.5', '1.0.0')).toBeNull()
    expect(newerLineThanData(null, '0.5.5')).toBeNull()
    expect(newerLineThanData('PassiveTree-1.0', null)).toBeNull()
  })
})

describe('analyze on a newer line', () => {
  const doc = mainWithReferenceDefence() as { charModel: Record<string, unknown> }

  it('sets newerLine and warns when the data version is given', async () => {
    const a = await analyzeCharacter({ ...doc, charModel: { ...doc.charModel, passiveTreeName: 'PassiveTree-1.0' } }, { dataVersion: DATA })
    expect(a.newerLine).toEqual({ character: '1.0', data: '0.5' })
    expect(a.warnings.some((w) => w.includes('1.0 league line') && w.includes('Crit'))).toBe(true)
    expect(a.recommendations.recommendations.some((r) => r.id === 'dps-crit-uninvested')).toBe(false)
  })

  it('gates nothing on the data line, or without a data version or tree', async () => {
    const same = await analyzeCharacter({ ...doc, charModel: { ...doc.charModel, passiveTreeName: 'PassiveTree-0.5' } }, { dataVersion: DATA })
    expect(same.newerLine).toBeNull()
    const unknown = await analyzeCharacter({ ...doc, charModel: { ...doc.charModel, passiveTreeName: 'PassiveTree-1.0' } })
    expect(unknown.newerLine).toBeNull()
  })
})
