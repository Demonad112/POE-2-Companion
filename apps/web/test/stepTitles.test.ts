import { describe, expect, it } from 'vitest'
import { campaignActs, isRewardStep } from '@/data/campaign'
import { CAMPAIGN_STEP_TITLES } from '@/data/campaignStepTitles'
import { STEP_TITLES } from '@/data/stepTitles'
import { capLine } from '@/lib/companionTree'
import { orderedSteps } from '@/lib/roadmapOrder'

describe('stepTitles', () => {
  it('matches the roadmap ids, titles and order', () => {
    expect(STEP_TITLES).toEqual(orderedSteps.map(({ id, title }) => ({ id, title })))
  })

  it('matches the Campaign reward ids, titles and order, without the route zones', () => {
    expect(CAMPAIGN_STEP_TITLES).toEqual(campaignActs.flatMap((a) => a.steps.filter(isRewardStep).map(({ id, title }) => ({ id, title }))))
  })

  it('fits every Campaign line in the companion cap uncut', () => {
    for (const { title } of CAMPAIGN_STEP_TITLES) {
      const line = `Next in the Campaign: ${title}.`
      expect(capLine(line)).toBe(line)
    }
  })
})
