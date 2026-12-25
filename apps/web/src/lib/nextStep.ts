/**
 * Which step comes next, across the Campaign and the endgame Checklist. Pure: Home and the companion pass in ids and
 * titles only, so the guide text stays out of their bundles.
 */
export interface StepRef {
  id: string
  title: string
}

export interface NextStep {
  list: 'campaign' | 'checklist'
  step: StepRef
  /** False while the player has ticked nothing in either list. */
  started: boolean
}

/**
 * Any Checklist step ticked: the next Checklist step. Only Campaign steps ticked: the next one, then the Checklist once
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
    const step = campaign.find((s) => !ticked.has(s.id))
    if (step) return { list: 'campaign', step, started }
  }
  const step = checklist.find((s) => !ticked.has(s.id))
  return step ? { list: 'checklist', step, started } : null
}

/** The in-app link to a step. */
export const stepHref = (n: NextStep): string => `/${n.list}#${n.step.id}`
