/** #243: Basic readers aren't told which removed 0.5 node a 1.0 one replaces. Pro keeps it. */
import { describe, expect, it } from 'vitest'
import { atlasClusters, memoryForks } from '@/data/atlasTree'
import { atlasMechanicHref, readMechanic } from '@/lib/atlasMechanic'
import { isShown } from '@/lib/visibleRows'

const rows = [...atlasClusters, ...memoryForks].filter(isShown)

describe('Atlas text', () => {
  it('names no 0.5 patch in Basic', () => {
    expect(rows.filter((r) => /0\.5\b/.test(r.description)).map((r) => r.id)).toEqual([])
  })

  it('keeps the replaced node in Pro, after the same description', () => {
    const pro = rows.filter((r) => /0\.5\b/.test(r.descriptionPro ?? ''))
    expect(pro).toHaveLength(14)
    for (const r of pro) expect(r.descriptionPro!.startsWith(r.description), r.id).toBe(true)
  })
})

// That the link opens the tab is in e2e/dash-atlas.spec.ts.
describe('?mechanic= on the Atlas page', () => {
  it('reads back what the links write, and nothing else', () => {
    expect(readMechanic(new URL(atlasMechanicHref('breach'), 'https://x').searchParams)).toBe('breach')
    expect(readMechanic(new URLSearchParams('mechanic=nope'))).toBeNull()
    expect(readMechanic(new URLSearchParams())).toBeNull()
  })
})
