import { describe, expect, it } from 'vitest'
import { nextStep, stepHref } from '@/lib/nextStep'

const campaign = [{ id: 'campaign-a', title: 'A' }, { id: 'campaign-b', title: 'B' }]
const checklist = [{ id: 'step-1', title: 'One' }, { id: 'step-2', title: 'Two' }]
const at = (campaignDone: string[], checklistDone: string[]) => nextStep({ campaign, checklist, campaignDone, checklistDone })

describe('nextStep: one rule for Home and the ghost', () => {
  it('offers the first Campaign step, not started, when nothing is ticked', () => {
    expect(at([], [])).toEqual({ list: 'campaign', step: campaign[0], started: false })
  })
  it('follows the Campaign while only Campaign steps are ticked', () => {
    expect(at(['campaign-a'], [])).toEqual({ list: 'campaign', step: campaign[1], started: true })
    expect(at(['campaign-b'], [])?.step.id).toBe('campaign-a')
  })
  it('moves to the Checklist once the Campaign is finished', () => {
    expect(at(['campaign-a', 'campaign-b'], [])).toEqual({ list: 'checklist', step: checklist[0], started: true })
  })
  it('follows the Checklist as soon as any of its steps is ticked', () => {
    expect(at(['campaign-a'], ['step-1'])).toEqual({ list: 'checklist', step: checklist[1], started: true })
  })
  it('is null when the Checklist is finished', () => {
    expect(at(['campaign-a'], ['step-1', 'step-2'])).toBeNull()
  })
  it('ignores ids that are in neither list (retired steps)', () => {
    expect(at(['campaign-retired'], ['step-retired'])).toEqual({ list: 'campaign', step: campaign[0], started: false })
  })
  it('links to the step on its own page', () => {
    expect(stepHref(at(['campaign-a'], [])!)).toBe('/campaign#campaign-b')
    expect(stepHref(at([], ['step-1'])!)).toBe('/checklist#step-2')
  })
})
