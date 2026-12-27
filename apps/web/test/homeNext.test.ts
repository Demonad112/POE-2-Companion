import { describe, expect, it } from 'vitest'
import { campaignActs, isRewardStep } from '@/data/campaign'
import { homeNext, type HomeStep } from '@/lib/homeNext'
import { RETURNING_BOOTSTRAP } from '@/lib/returning'
import { campaignHomeSteps, checklistHomeSteps } from '@/lib/stepSummary'

const campaign = campaignHomeSteps()
const checklist = checklistHomeSteps()
const at = (campaignDone: string[], checklistDone: string[] = [], recentHref?: string) =>
  homeNext({ campaign, checklist, campaignDone, checklistDone, recentHref })
const act = (n: number) => campaignActs[n - 1]!.steps.filter(isRewardStep).map((s) => s.id)
const BENCH = 'campaign-a1-salvaging-bench'

describe('homeNext: what the Home panel says (HOME-1, HOME-2, HOME-5)', () => {
  it('starts a new player on the first Campaign card, with the Checklist one tap away', () => {
    const v = at([])
    expect(v).toMatchObject({
      where: 'Act 1, Clearfell',
      title: 'Kill Beira of the Rotten Pack',
      why: '+10% Cold Resistance, permanent.',
      cardId: 'campaign-a1-beira',
      primary: { label: 'Show me how', href: '/campaign#campaign-a1-beira' },
      second: { label: 'Analyse my character', href: '/character' },
      offerChecklist: true,
      progress: null,
      missed: null,
    })
  })

  it('stays in the act the player is in and shows the skipped bench as missed', () => {
    const v = at([...act(1).filter((id) => id !== BENCH), act(2)[0]!])
    expect(v.where).toMatch(/^Act 2, /)
    expect(v.cardId).toBe(act(2)[1])
    expect(v.offerChecklist).toBe(false)
    expect(v.progress).toEqual({ label: 'Campaign', done: 6, total: campaign.length })
    expect(v.missed).toEqual({ act: 1, title: 'Unlock the Salvaging Bench', href: `/campaign#${BENCH}`, more: 0 })
  })

  it('names the first missed step and counts the rest', () => {
    expect(at([act(3)[0]!]).missed).toMatchObject({ act: 1, more: act(1).length + act(2).length - 1 })
  })

  it('never lists the next step as missed too', () => {
    const all = campaign.map((s) => s.id)
    const v = at(all.filter((id) => id !== BENCH))
    expect(v.primary.href).toBe(`/campaign#${BENCH}`)
    expect(v.missed).toBeNull()
    expect(v.cardId).toBeNull() // a bench has no card
  })

  it('moves to the Checklist, and offers the player their own character once there is one', () => {
    const done = campaign.map((s) => s.id)
    expect(at(done, [checklist[0]!.id])).toMatchObject({
      where: `Checklist, ${checklist[1]!.group}`,
      cardId: null,
      primary: { label: 'Open this step', href: `/checklist#${checklist[1]!.id}` },
      second: { label: 'Analyse my character', href: '/character' },
      progress: { label: 'Checklist', done: 1, total: checklist.length },
    })
    expect(at(done, [checklist[0]!.id], '/character?x=1').second).toEqual({ label: 'Open my character', href: '/character?x=1' })
  })

  it('has something left to do when the Checklist is finished', () => {
    expect(at([], checklist.map((s) => s.id))).toMatchObject({
      eyebrow: 'All done',
      title: 'Checklist complete',
      primary: { label: 'Analyse my character', href: '/character' },
      second: { label: 'Plan my Atlas', href: '/atlas' },
    })
  })
})

describe('the steps Home gets from the guide', () => {
  it('drops the zone from a title that the line above already names', () => {
    const titles = campaign.map((s) => s.title)
    expect(titles).toContain('Place both clan relics on the altar')
    expect(titles).toContain('Kill Omniphobia, Fear Manifest')
    expect(titles).toContain('Kill the Vermin Lord and claim the vial')
    expect(titles).toContain('Give Shambrin the Final Letter from Deshar')
    for (const s of campaign) expect(s.title.toLowerCase()).not.toContain(` in ${s.group.replace(/^Act \d, /, '').toLowerCase()}`)
  })

  it('gives every step a reason and a place', () => {
    for (const s of [...campaign, ...checklist] satisfies HomeStep[]) {
      expect(s.why, s.id).not.toBe('')
      expect(s.group, s.id).not.toBe('')
    }
  })
})

describe('RETURNING_BOOTSTRAP', () => {
  const run = (saved: string | null) => {
    const set: string[] = []
    new Function('localStorage', 'document', RETURNING_BOOTSTRAP)(
      { getItem: () => saved },
      { documentElement: { setAttribute: (name: string) => set.push(name) } },
    )
    return set
  }
  it('marks a player with a tick, so the first paint never names a step they have done', () => {
    expect(run(JSON.stringify({ version: 1, campaign: { doneStepIds: ['campaign-a1-beira'] } }))).toEqual(['data-progress'])
    expect(run(JSON.stringify({ version: 1, checklist: { completedStepIds: ['step-gateways'] } }))).toEqual(['data-progress'])
  })
  it('marks a saved character apart from ticks', () => {
    expect(run(JSON.stringify({ version: 1, character: { snapshots: [{ key: 'a' }] } }))).toEqual(['data-returning'])
  })
  it('leaves a new player alone', () => {
    expect(run(null)).toEqual([])
    expect(run(JSON.stringify({ version: 1, campaign: { doneStepIds: [] }, checklist: { completedStepIds: [] } }))).toEqual([])
  })
})
