/** CL9: the Checklist's own description promises only the phases that have a shown step. */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { stepsByPhase } from '@/lib/roadmapOrder'

const page = readFileSync(fileURLToPath(new URL('../src/app/checklist/page.tsx', import.meta.url)), 'utf8')
const done = readFileSync(fileURLToPath(new URL('../src/components/checklist/NextStepCard.tsx', import.meta.url)), 'utf8')

describe('Checklist page copy', () => {
  it('names the farming loop only while that phase has a step to show', () => {
    const shown = new Set(stepsByPhase.map((g) => g.phase))
    if (!shown.has('juiced-farming')) expect(page).not.toMatch(/farming loop/i)
  })

  it('sends a finished checklist to the Farm list by its menu name, as a link', () => {
    expect(done).not.toContain('Farming Dashboard')
    expect(done).toContain('href={FARM_HREF}')
  })
})

// CL10: Home sends a player here once Campaign is finished, so the first step can't tell them to finish it.
describe('Checklist first step', () => {
  it('reads right for a player who has just finished Campaign', async () => {
    const { orderedSteps } = await import('@/lib/roadmapOrder')
    expect(orderedSteps[0]!.id).toBe('step-campaign-end')
    expect(orderedSteps[0]!.title).not.toMatch(/finish (the )?campaign/i)
  })
})
