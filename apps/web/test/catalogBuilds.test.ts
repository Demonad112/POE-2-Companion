import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Analysis } from '@poe2/core'
import { orderedBuilds } from '@/components/character/BuildList'
import { ANALYZABLE_BUILDS, fetchCatalogReference } from '@/lib/catalogBuilds'
import { characterName } from '@/lib/characterName'
import { EXAMPLE_BUILD_ID, EXAMPLE_CODE_PATH } from '@/lib/exampleCharacter'
import { manualReference, referenceName } from '@/lib/referenceBuild'

const FIRE_TRAP = ANALYZABLE_BUILDS[0]!
const shipped = (path: string) => readFileSync(resolve(__dirname, `../public${path}`), 'utf8')

afterEach(() => vi.unstubAllGlobals())

describe('listed builds', () => {
  it('are the five with a checked code, lowest level first', () => {
    expect(ANALYZABLE_BUILDS.map((b) => b.id)).toEqual([
      'shadow-fire-trap-22',
      'oracle-detonate-dead-90',
      'lich-essence-drain-96',
      'lich-despair-96',
      'smith-of-kitava-shield-wall-99',
    ])
  })

  it('load as a reference under the listed name and store nothing themselves', async () => {
    const storage = { getItem: vi.fn(), setItem: vi.fn(), removeItem: vi.fn() }
    vi.stubGlobal('window', { localStorage: storage, sessionStorage: storage })
    vi.stubGlobal('fetch', vi.fn(async () => new Response(shipped(FIRE_TRAP.pob.codePath))))
    const got = await fetchCatalogReference(FIRE_TRAP)
    expect(got).toMatchObject({ ok: true, reference: { id: 'catalog-shadow-fire-trap-22', title: FIRE_TRAP.name, source: 'catalog' } })
    expect(storage.setItem).not.toHaveBeenCalled()
  })

  it('say which build failed, offline or missing, and store nothing', async () => {
    const storage = { getItem: vi.fn(), setItem: vi.fn(), removeItem: vi.fn() }
    vi.stubGlobal('window', { localStorage: storage, sessionStorage: storage })
    for (const fetch of [async () => Promise.reject(new TypeError('offline')), async () => new Response('', { status: 404 })]) {
      vi.stubGlobal('fetch', fetch)
      expect(await fetchCatalogReference(FIRE_TRAP)).toEqual({ ok: false, error: expect.stringContaining(FIRE_TRAP.name) })
    }
    expect(storage.setItem).not.toHaveBeenCalled()
    expect(storage.removeItem).not.toHaveBeenCalled()
  })

  it('include the example character, from the same file', () => {
    expect(ANALYZABLE_BUILDS.find((b) => b.id === EXAMPLE_BUILD_ID)?.pob.codePath).toBe(EXAMPLE_CODE_PATH)
  })

  it('come closest first, with the loaded example last because it is the same character', () => {
    const oracle = { className: 'Oracle', level: 90 }
    expect(orderedBuilds(oracle, null)[0]!.id).toBe(EXAMPLE_BUILD_ID)
    const withExample = orderedBuilds(oracle, EXAMPLE_BUILD_ID)
    expect(withExample.at(-1)!.id).toBe(EXAMPLE_BUILD_ID)
    expect(withExample).toHaveLength(5)
    expect(orderedBuilds(null, null)).toEqual(ANALYZABLE_BUILDS)
  })
})

describe('names', () => {
  it('a listed build keeps its listed name; a pasted one uses the name in its code', () => {
    expect(referenceName({ source: 'catalog', title: 'Fire Trap' }, 'SomeoneElse')).toBe('Fire Trap')
    const pasted = manualReference('x')
    expect(referenceName(pasted, 'Athrynas')).toBe('Athrynas')
    expect(referenceName(pasted, '')).toBe('Pasted build')
    expect(referenceName(pasted)).toBe('Pasted build')
  })

  it('a character without a name is "Your character", whatever it came from', () => {
    const named = (name: string, source: string) => characterName({ identity: { name }, source } as unknown as Analysis)
    expect(named('', 'pob-export')).toBe('Your character')
    expect(named('', 'poe.ninja')).toBe('Your character')
    expect(named('Athrynas', 'pob-export')).toBe('Athrynas')
  })
})
