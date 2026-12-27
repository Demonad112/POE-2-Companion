/**
 * Which step comes next, across the Campaign and the endgame Checklist. Pure: Home and the companion pass in ids and
 * titles only, so the guide text stays out of their bundles.
 */
import { campaignNext } from './campaignNext'

export interface StepRef {
  id: string
  title: string
}

export interface NextStep<T extends StepRef = StepRef> {
  list: 'campaign' | 'checklist'
  step: T
  /** False while the player has ticked nothing in either list. */
  started: boolean
  /** Campaign steps from earlier acts that are still open. Left out when there are none. */
  missed?: T[]
}

/**
 * Any Checklist step ticked: the next Checklist step. Otherwise the next Campaign step (`campaignNext`), from the first
 * one when nothing is ticked, then the Checklist once the Campaign is finished. Ids in neither list (retired steps)
 * don't count. Null once the Checklist is finished.
 */
export function nextStep<T extends StepRef>({
  campaign,
  checklist,
  campaignDone,
  checklistDone,
}: {
  campaign: readonly T[]
  checklist: readonly T[]
  campaignDone: readonly string[]
  checklistDone: readonly string[]
}): NextStep<T> | null {
  const ticked = new Set([...campaignDone, ...checklistDone])
  const inChecklist = checklist.some((s) => ticked.has(s.id))
  const started = inChecklist || campaign.some((s) => ticked.has(s.id))
  if (!inChecklist) {
    const rule = campaignNext(campaign.map((s) => s.id), ticked)
    const step = campaign.find((s) => s.id === rule.nextId)
    const missed = campaign.filter((s) => rule.missedIds.includes(s.id))
    if (step) return { list: 'campaign', step, started, ...(missed.length ? { missed } : {}) }
  }
  const step = checklist.find((s) => !ticked.has(s.id))
  return step ? { list: 'checklist', step, started } : null
}

/** The in-app link to a step. */
export const stepHref = (n: Pick<NextStep, 'list' | 'step'>): string => `/${n.list}#${n.step.id}`
