/**
 * Phase B of the 2026-12 web audit: no 0.5.x content sits under a 1.0 label. Each label is derived from the rows it
 * describes (their `asOfPatch`, the reward steps), so it can't drift from them.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { comparePatch, farmCardDesc, newestPatch, patchStory } from '@/lib/patch'
import { TIER_LIST_PATCH, farmingStrategies } from '@/data/strategies'
import { START_CLASSES } from '@/data/startClasses'
import { REWARD_COUNT_LABEL, REWARD_STEP_COUNTS, campaignActs } from '@/data/campaign'
import { DATA_STATUS } from '@/data/dataStatus'
import { isRewardStep } from '@/components/campaign/rewardLabels'
import { metaBuildsTab, splitMetaBuilds } from '@/lib/metaBuildsLive'
import { SourceFlag } from '@/components/shared/SourceFlag'
import type { MetaBuild } from '@/lib/types'

const row = (asOfPatch: string) => ({ source: { asOfPatch } })

describe('newestPatch', () => {
  it('orders numeric patches and hotfixes within their lettered releases', () => {
    expect(comparePatch('1.0.9', '1.0.10')).toBeLessThan(0)
    expect(comparePatch('1.0.0c Hotfix 15', '1.0.0d')).toBeLessThan(0)
    expect(comparePatch('1.0.0c Hotfix 2', '1.0.0c Hotfix 10')).toBeLessThan(0)
    expect(comparePatch('1.0.0c Hotfix', '1.0.0c Hotfix 1')).toBe(0)
  })
  it('picks the newest patch by number, hotfix letters and ".x" included', () => {
    expect(newestPatch([row('0.5.4b'), row('0.5.5'), row('0.5.x')])).toBe('0.5.5')
    expect(newestPatch([row('0.5.4'), row('0.5.4b')])).toBe('0.5.4b')
    expect(newestPatch([row('0.5.5'), row('1.0')])).toBe('1.0')
    expect(newestPatch([])).toBeNull()
  })
})

describe('B1: the farm card and the hero', () => {
  it('derives the tier-list patch from the ranked strategy rows', () => {
    expect(TIER_LIST_PATCH).toBe(newestPatch(farmingStrategies.filter((s) => s.tier)))
    expect(TIER_LIST_PATCH).toBe('1.0')
  })

  it('names the ranks\' line on the farm card once a newer line is live', () => {
    expect(farmCardDesc('0.5.5', '1.0.0')).toBe('What to farm and what each boss needs. Ranks are from 0.5.')
    expect(farmCardDesc('1.0', '1.0.0')).toBe('What to farm in 1.0, and what each boss needs.')
    expect(farmCardDesc('0.5.4b', '0.5.5')).toBe('What to farm in 0.5, and what each boss needs.')
  })

  it('keeps every card line short', () => {
    for (const [t, l] of [['0.5.5', '1.0.0'], ['1.0', '1.0.0']]) expect(farmCardDesc(t, l).length).toBeLessThanOrEqual(60)
  })

  it('the lede says some guides are still references when the guides predate the live line', () => {
    const s = patchStory('1.0.0', '1.0.0', '0.5.5')
    expect(s.lede).toBe('Your 1.0.0 endgame guide: what to do next and why. Some guides are still 0.5 references.')
    expect(s.statusHeading).toBe('What works right now')
    expect(patchStory('1.0.0', '1.0.0', '1.0').lede).toBe('Your 1.0.0 endgame guide: what to do next and why, in a line or two.')
  })
})

describe('B2: /start sources each class', () => {
  it('every class carries its own source; the 1.0 classes are 1.0 rows', () => {
    for (const c of START_CLASSES) expect(c.source.asOfPatch, c.id).toBeTruthy()
    // F13: every class carries a rough 1.0 starter rank, so every row is sourced on 1.0.
    for (const c of START_CLASSES) expect(c.source.asOfPatch, c.id).toBe('1.0')
    for (const c of START_CLASSES) expect(c.starterRank, c.id).toMatch(/^[SABC]$/)
  })

  it('flags no class under 1.0 once the F13 starter ranks are applied', () => {
    const flag = (id: string) =>
      renderToStaticMarkup(createElement(SourceFlag, { source: START_CLASSES.find((c) => c.id === id)!.source, livePatch: '1.0.0' }))
    expect(flag('warrior')).not.toContain('Written for 0.5')
    expect(flag('duelist')).toBe('')
    expect(flag('shadow')).toBe('')
  })
})

describe('B3: reward counts come from the reward steps', () => {
  it('splits the tracker\'s steps into permanent rewards and bench unlocks', () => {
    const rewardSteps = campaignActs.flatMap((a) => a.steps).filter(isRewardStep)
    expect(REWARD_STEP_COUNTS.permanent + REWARD_STEP_COUNTS.bench).toBe(rewardSteps.length)
    expect(REWARD_STEP_COUNTS).toEqual({ permanent: 26, bench: 2 })
    expect(REWARD_COUNT_LABEL).toBe('26 permanent rewards + 2 bench unlocks')
  })

  it('the readiness list uses the same words', () => {
    expect(DATA_STATUS.find((r) => r.id === 'campaign')!.note.pro).toContain(REWARD_COUNT_LABEL)
  })
})

describe('B4: the Builds tab', () => {
  const build = (id: string, asOfPatch: string): MetaBuild => ({
    id,
    name: id,
    ascendancy: '—',
    budgetTier: 'mid',
    role: '',
    source: { sourceDoc: 'strategy-guide', asOfPatch, verified: 'confirmed' },
  })

  it('drops the count and names the older line when the live line has no meta', () => {
    const tab = metaBuildsTab(splitMetaBuilds([build('a', '0.5.4b'), build('b', '0.5.5')], '1.0.0'))
    expect(tab).toEqual({ label: 'Meta builds (0.5.x)', olderLine: '0.5.x' })
  })

  it('counts only current rows when there are some', () => {
    expect(metaBuildsTab(splitMetaBuilds([build('a', '0.5.5'), build('b', '1.0')], '1.0.0'))).toEqual({
      label: 'Meta builds',
      count: 1,
      olderLine: '0.5.x',
    })
    expect(metaBuildsTab(splitMetaBuilds([build('b', '1.0')], '1.0.0'))).toEqual({ label: 'Meta builds', count: 1, olderLine: null })
  })
})
