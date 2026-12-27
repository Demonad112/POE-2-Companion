import { describe, expect, it } from 'vitest'
import { campaignActs, isRewardStep } from '@/data/campaign'
import { RELIQUARY_CARDS } from '@/data/reliquary'
import { BENCH_IDS, actOf, campaignNext, isBench } from '@/lib/campaignNext'
import { nextStep } from '@/lib/nextStep'
import { binderState } from '@/lib/reliquaryBinder'
import { campaignStepRefs } from '@/lib/stepSummary'

const ids = campaignStepRefs().map((s) => s.id)
const act1 = RELIQUARY_CARDS.filter((c) => c.act === 1).map((c) => c.id)
const BENCH = 'campaign-a1-salvaging-bench'
const ALTAR = 'campaign-a2-charm-altar'
const at = (...done: string[]) => campaignNext(ids, new Set(done))

describe('campaignNext: one "what is next" rule', () => {
  it('reads the act and the benches from the ids the guide really uses', () => {
    for (const act of campaignActs) {
      for (const step of act.steps.filter(isRewardStep)) {
        expect(actOf(step.id), step.id).toBe(act.act)
        expect(isBench(step.id), step.id).toBe(step.rewards?.some((r) => r.kind === 'bench') ?? false)
      }
    }
    expect([...BENCH_IDS].sort()).toEqual(ids.filter(isBench).sort())
  })

  it('starts on the first card with nothing missed', () => {
    expect(at()).toEqual({ now: 1, nextId: 'campaign-a1-beira', missedIds: [] })
  })

  it('moves past a skipped Act 1 bench and shows it as missed once Act 2 is started', () => {
    expect(at(...act1, 'campaign-a2-kabala')).toEqual({ now: 2, nextId: ALTAR, missedIds: [BENCH] })
  })

  it('does not let an open bench hold an act whose cards are all claimed', () => {
    expect(at(...act1)).toEqual({ now: 2, nextId: 'campaign-a2-kabala', missedIds: [BENCH] })
  })

  it('never puts a bench ahead of an open card in the same act', () => {
    expect(at(...act1.slice(0, 4)).nextId).toBe('campaign-a1-candlemass')
  })

  it('goes back for a missed bench once every card is claimed', () => {
    const cards = RELIQUARY_CARDS.map((c) => c.id)
    expect(at(...cards, 'campaign-act3-reforge-bench').nextId).toBe(BENCH)
    expect(at(...ids).nextId).toBeNull()
  })

  it('gives Home and the Reliquary the same next card', () => {
    const done = [...act1, 'campaign-a2-kabala']
    const home = nextStep({ campaign: campaignStepRefs(), checklist: [], campaignDone: done, checklistDone: [] })
    expect(home?.step.id).toBe(ALTAR)
    expect(home?.missed?.map((s) => s.id)).toEqual([BENCH])
    expect(binderState(new Set(done)).next?.id).toBe(ALTAR)
  })

  it('counts a bench tick from a later act for the Reliquary too', () => {
    const s = binderState(new Set(['campaign-act3-reforge-bench']))
    expect([s.now, s.next?.id]).toEqual([3, 'campaign-a3-silverfist'])
  })
})
