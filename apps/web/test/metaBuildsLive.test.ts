/**
 * 0.3: a meta list written for an earlier league line is demoted, not shown as the current meta, once LIVE_PATCH moves
 * to a new line (0.5 builds under 1.0). Point patches inside a line keep it current.
 */
import { describe, expect, it } from 'vitest'
import { metaBuilds } from '@/data/metaBuilds'
import { META_BUILDS, splitMetaBuilds } from '@/lib/metaBuildsLive'
import { searchIndex } from '@/lib/searchIndex'
import type { MetaBuild } from '@/lib/types'

const build = (id: string, asOfPatch: string): MetaBuild => ({
  id,
  name: id,
  ascendancy: '—',
  budgetTier: 'mid',
  role: '',
  source: { sourceDoc: 'strategy-guide', asOfPatch, verified: 'confirmed' },
})

describe('splitMetaBuilds', () => {
  it('moves rows from an earlier league line to older, keeping order', () => {
    const rows = [build('a', '0.5.4b'), build('b', '1.0.0'), build('c', '0.5.5')]
    const { current, older } = splitMetaBuilds(rows, '1.0.0')
    expect(current.map((b) => b.id)).toEqual(['b'])
    expect(older.map((b) => b.id)).toEqual(['a', 'c'])
  })

  it('keeps point patches inside the live line current', () => {
    const { current, older } = splitMetaBuilds([build('a', '0.5.4b')], '0.5.5')
    expect(current).toHaveLength(1)
    expect(older).toHaveLength(0)
  })

  it('demotes the whole shipped 0.5 list under 1.0', () => {
    const { current, older } = splitMetaBuilds(metaBuilds, '1.0.0')
    expect(current).toHaveLength(0)
    expect(older).toHaveLength(metaBuilds.length)
  })
})

describe('defaults without LIVE_PATCH', () => {
  it('shows every shipped build as current and indexes it for search', () => {
    expect(META_BUILDS.current).toHaveLength(metaBuilds.length)
    const ids = new Set(searchIndex.map((e) => e.id))
    for (const b of metaBuilds) expect(ids.has(b.id)).toBe(true)
  })
})
