/**
 * CHAR-8, 9, 10, 15: every tab gives the same first fix. Run on the exact codes the Builds tab ships
 * (`pob2/poe2db-1-0`; web's starterBuilds test keeps the copies equal), so the figures are the ones the page shows. The
 * re-saved copies in `reference/` can differ: PoB 0.27.0 and later ignore the quest rewards an older code carries, so
 * the Fire Trap has 10% less cold resistance and 20 less life there.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { gearCard, gearReview } from '../src/advice/gear-review.js'
import { nextSteps } from '../src/advice/build-summary.js'
import { verdict, weakestAxis } from '../src/advice/verdict.js'
import { analyzeCharacter } from '../src/analyze.js'
import { analyzeItem } from '../src/gear/analyze.js'
import { rankImprovements } from '../src/gear/improvements.js'
import { rankReplacements } from '../src/gear/priority.js'
import { ModTiers, type ModTierData, type MonkGloveEntry } from '../src/gear/tiers.js'
import { SupportCatalog } from '../src/gems/catalog.js'
import { pobToCharModel } from '../src/pob/to-model.js'
import { damageAxis } from '../src/score/damage-axis.js'
import { defenceAxis } from '../src/score/defence-axis.js'

const data = (f: string) => JSON.parse(readFileSync(fileURLToPath(new URL(`../../data/generated/${f}`, import.meta.url)), 'utf8')) as unknown
const tiers = new ModTiers(data('mod-tiers.json') as ModTierData).withMonkGloves(data('monk-gloves.json') as MonkGloveEntry[])
const catalog = new SupportCatalog(data('pob-skills.json') as ConstructorParameters<typeof SupportCatalog>[0])
const { life } = data('monster-stats.json') as { life: Record<string, number> }

async function load(name: string) {
  const code = readFileSync(fileURLToPath(new URL(`pob2/poe2db-1-0/${name}.code.txt`, import.meta.url)), 'utf8').trim()
  const a = await analyzeCharacter(await pobToCharModel(code), { source: 'pob-export', tiers, catalog })
  const level = a.identity.level
  const review = gearReview({ analysis: a, tiers, skillTypes: a.dps.primary ? catalog.activeTypes(a.dps.primary.name) : null })
  const defence = defenceAxis(a.assessment, a.defense, level)
  const damage = damageAxis({ dps: a.dps.primary?.dps, life })
  const items = a.items.filter((i) => i.active).map((i) => analyzeItem(i, tiers, a.defense))
  const scores = new Map(review.report.slots.map((s) => [s.slotId, s.score]))
  const { ranked } = rankReplacements(items, a.defense, a.attribution, tiers, scores, review.swaps)
  const input = { defence, defense: a.defense, gear: review, damage, level }
  const steps = nextSteps({ defence, swaps: review.swaps, damage, damageLever: 'Do more damage', lead: weakestAxis(input) })
  return { a, scores, review, items, ranked, steps, said: verdict(input) }
}

const REFERENCES = [
  'lich-despair-96',
  'lich-essence-drain-96',
  'oracle-detonate-dead-90',
  'shadow-fire-trap-22',
  'smith-of-kitava-shield-wall-99',
]

describe.each(REFERENCES)('%s', async (name) => {
  const { review, items, ranked, steps } = await load(name)
  const swap = review.swaps[0]

  it('the gear grade card leads with the item in the first gear step, and still says what is over the cap', () => {
    const card = gearCard(review)
    if (swap) {
      const step = steps.find((s) => s.area === 'gear')!.text
      expect(`${card.headline} ${card.advice!.basic}`).toMatch(new RegExp(swap.slotLabel, 'i'))
      expect(step.startsWith(`${swap.slotLabel}: `)).toBe(true)
      expect(step).toContain(swap.candidates[0]!.text!)
      expect(card.advice!.basic).toContain(swap.candidates[0]!.text!)
    }
    if (review.focus) expect(`${card.headline} ${card.also?.basic ?? ''}`).toContain(`${review.focus.wasted}%`)
  })

  it('Gear puts the item in the first gear step first, and marks that line as change 1 (CHAR-8)', () => {
    if (!swap) {
      expect(steps.some((s) => s.area === 'gear')).toBe(false)
      return
    }
    expect(steps.find((s) => s.area === 'gear')?.text).toBe(swap.plain)
    expect(ranked[0]!.slotId).toBe(swap.slotId)
    const item = items.find((i) => i.slotId === swap.slotId)!
    const first = rankImprovements(item, review.swaps)[0]!
    expect(first).toMatchObject({ kind: 'wasted', rank: 1 })
    expect(item.mods[first.modIndex!]!.id).toBe(swap.line.modId)
  })
})

it('the gear card does not deny a wasted line that has nothing to swap it for', () => {
  const report = (wasted: unknown[]) => ({ slots: [{ wasted }] }) as never
  expect(gearCard({ swaps: [], focus: null, report: report([{}]) })).toMatchObject({ headline: 'No clearly better swap', advice: null })
  expect(gearCard({ swaps: [], focus: null, report: report([]) }).headline).toBe('No wasted lines')
})

describe('the Detonate Dead build', async () => {
  const { a, review } = await load('oracle-detonate-dead-90')

  it('has a line to swap, so the agreement test above is not empty', () => {
    expect(review.swaps[0]?.slotLabel).toBe('Amulet')
  })

  it('is not told it leans on evasion it does not have (CHAR-9)', () => {
    const gap = a.assessment.weaknesses.find((w) => w.text.startsWith('Little armour'))!
    expect(gap.text).toBe('Little armour or block, and no real evasion (0% evade)')
  })
})

describe('while a resistance is short', async () => {
  const { a, items, scores, ranked } = await load('oracle-detonate-dead-90')

  it('an item that can close it still comes before a swap on one that cannot (HG1-10)', () => {
    const closes = (r: (typeof ranked)[number]) => Object.keys(r.closes).length > 0
    const cannot = ranked.find((r) => !closes(r))!
    expect(closes(ranked[0]!)).toBe(true)
    const swapOnIt = { slotId: cannot.slotId, line: { text: 'x' } } as never
    const again = rankReplacements(items, a.defense, a.attribution, tiers, scores, [swapOnIt]).ranked
    expect(closes(again[0]!)).toBe(true)
    expect(again.find((r) => !closes(r))!.slotId).toBe(cannot.slotId)
  })
})

describe('the level 22 Fire Trap build (CHAR-10)', async () => {
  const { said, steps } = await load('shadow-fire-trap-22')

  it('is told to raise a resistance before maps, not how slowly it kills an endgame rare', () => {
    expect(said).toEqual({
      axis: 'defence',
      text: 'Lightning resistance is −41%. Raise it before maps.',
      detail: 'This build is level 22, and the grades compare it with endgame.',
    })
  })

  it('opens the steps with the same resistance', () => {
    expect(steps[0]).toMatchObject({ area: 'defence', tip: { kind: 'res-gap', type: 'lightning' } })
  })
})
