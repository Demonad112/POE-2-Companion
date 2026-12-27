/** What Home's next-step panel says, from the saved ticks. Pure: the server page passes the steps in as props. */
import { actOf, isBench } from './campaignNext'
import { nextStep, stepHref, type StepRef } from './nextStep'
import { countIn } from './progressCount'

export interface HomeStep extends StepRef {
  /** One short reason. */
  why: string
  /** "Act 2, Keth" for a Campaign step, the phase for a Checklist step. */
  group: string
}

interface Action {
  label: string
  href: string
}

export interface HomeNext {
  eyebrow: string
  where: string
  title: string
  why: string
  /** The step's Reliquary card. Null for the steps that have none. */
  cardId: string | null
  primary: Action
  second: Action
  /** Nothing is ticked: also offer the Checklist, for a player who is past the Campaign. */
  offerChecklist: boolean
  /** Null while nothing in the list is ticked. */
  progress: { label: string; done: number; total: number } | null
  /** The first open step from an earlier act, and how many more there are. */
  missed: { act: number; title: string; href: string; more: number } | null
}

const ANALYSE: Action = { label: 'Analyse my character', href: '/character' }

export function homeNext({
  campaign,
  checklist,
  campaignDone,
  checklistDone,
  recentHref,
}: {
  campaign: readonly HomeStep[]
  checklist: readonly HomeStep[]
  campaignDone: readonly string[]
  checklistDone: readonly string[]
  /** Where the last imported character opens. */
  recentHref?: string
}): HomeNext {
  const mine: Action = recentHref ? { label: 'Open my character', href: recentHref } : ANALYSE
  const next = nextStep({ campaign, checklist, campaignDone, checklistDone })
  if (!next) {
    return {
      eyebrow: 'All done',
      where: 'Every step is ticked',
      title: 'Checklist complete',
      why: 'Keep improving your character, or fill in the rest of your Atlas.',
      cardId: null,
      primary: mine,
      second: { label: 'Plan my Atlas', href: '/atlas' },
      offerChecklist: false,
      progress: null,
      missed: null,
    }
  }

  const { list, step } = next
  const inCampaign = list === 'campaign'
  const steps = inCampaign ? campaign : checklist
  const done = countIn(steps.map((s) => s.id), inCampaign ? campaignDone : checklistDone)
  const [missed, ...more] = (next.missed ?? []).filter((s) => s.id !== step.id)
  return {
    eyebrow: 'Your next step',
    where: inCampaign ? step.group : `Checklist, ${step.group}`,
    title: step.title,
    why: step.why,
    cardId: inCampaign && !isBench(step.id) ? step.id : null,
    primary: { label: inCampaign ? 'Show me how' : 'Open this step', href: stepHref(next) },
    second: inCampaign ? ANALYSE : mine,
    offerChecklist: !next.started,
    progress: done > 0 ? { label: inCampaign ? 'Campaign' : 'Checklist', done, total: steps.length } : null,
    missed: missed ? { act: actOf(missed.id), title: missed.title, href: stepHref({ list, step: missed }), more: more.length } : null,
  }
}
