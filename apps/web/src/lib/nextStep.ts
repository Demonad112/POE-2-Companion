/**
 * Which step comes next, across the Campaign and the endgame Checklist. Pure: Home and the companion pass in ids and
 * titles only, so the guide text stays out of their bundles.
 */
import { campaignNext } from './campaignNext'

export interface StepRef {
  id: string
  title: string
}

export interface NextStep {
  list: 'campaign' | 'checklist'
  step: StepRef
  /** False while the player has ticked nothing in either list. */
  started: boolean
  /** Campaign steps from earlier acts that are still open. Left out when there are none. */
  missed?: StepRef[]
}

/**
 * Any Checklist step ticked: the next Checklist step. Only Campaign steps ticked: the next one (`campaignNext`), then the Checklist once
 * the Campaign is finished. Nothing ticked: the first Checklist step. Ids in neither list (retired steps) don't count.
 * Null once the Checklist is finished.
 */
export function nextStep({
  campaign,
  checklist,
  campaignDone,
  checklistDone,
}: {
  campaign: readonly StepRef[]
  checklist: readonly StepRef[]
  campaignDone: readonly string[]
  checklistDone: readonly string[]
}): NextStep | null {
  const ticked = new Set([...campaignDone, ...checklistDone])
  const inChecklist = checklist.some((s) => ticked.has(s.id))
  const inCampaign = campaign.some((s) => ticked.has(s.id))
  const started = inChecklist || inCampaign
  if (inCampaign && !inChecklist) {
    const rule = campaignNext(campaign.map((s) => s.id), ticked)
    const step = campaign.find((s) => s.id === rule.nextId)
    const missed = campaign.filter((s) => rule.missedIds.includes(s.id))
    if (step) return { list: 'campaign', step, started, ...(missed.length ? { missed } : {}) }
  }
  const step = checklist.find((s) => !ticked.has(s.id))
  return step ? { list: 'checklist', step, started } : null
}

/** The in-app link to a step. */
export const stepHref = (n: NextStep): string => `/${n.list}#${n.step.id}`
