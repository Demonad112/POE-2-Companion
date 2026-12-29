/** #249: the Mechanics tab numbers the rows it shows, each sub-tree row can be found on the map, and a repeat search still counts. */
import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MechanicSubTreeList } from '@/components/atlas/MechanicSubTreeList'
import { atlasClusters } from '@/data/atlasTree'
import { MECHANICS } from '@/lib/atlasMechanic'
import { onPage } from '@/lib/searchIndex'
import { isShown } from '@/lib/visibleRows'

vi.mock('@/components/atlas/ClusterNode', () => ({
  ClusterNode: ({ num }: { num?: number }) => <li data-num={num ?? 'none'} />,
}))

const shown = atlasClusters.filter(isShown)

describe('Mechanics tab', () => {
  it('numbers each mechanic from 1 with no gaps, whatever is hidden', () => {
    for (const mechanic of MECHANICS) {
      const html = renderToStaticMarkup(<MechanicSubTreeList clusters={shown} active={mechanic} onPick={() => {}} />)
      const nums = [...html.matchAll(/data-num="(\w+)"/g)].map((m) => m[1])
      expect(nums, mechanic).toEqual(nums.map((_, i) => String(i + 1)))
      expect(nums.length, mechanic).toBeGreaterThan(0)
    }
  })

  it('gives the Expedition row nodes to show on the map', () => {
    expect(shown.find((c) => c.id === 'cluster-expedition-atlas-tree')?.treeNodes).toContain('Feeling Lucky?')
  })
})

describe('onPage', () => {
  const here = { pathname: '/atlas/', search: '?mechanic=breach' }

  it('knows a ?mechanic= result is the page already open', () => {
    expect(onPage('/atlas?mechanic=breach', here)).toBe(true)
    expect(onPage('/atlas', here)).toBe(true)
  })

  it('sends another mechanic or page through the router', () => {
    expect(onPage('/atlas?mechanic=ritual', here)).toBe(false)
    expect(onPage('/dashboard', here)).toBe(false)
  })
})
