/** Batch 5, the final phone review: one test per fault that can be checked without a browser. */

import { describe, expect, it } from 'vitest'
import { gearVerdict } from '@/components/character/AxisReview'
import { BUILDS } from '@/data/starterBuilds'
import { DATA_STATUS, STATE_LABEL, stateWord } from '@/data/dataStatus'
import { roadmapSteps } from '@/data/roadmap'
import { watchClose } from '@/lib/closeOnBack'
import { critMultiplierText } from '@/lib/crit'
import { gaugeModel } from '@/lib/gauge'
import { playerEngineLine } from '@/lib/pobEngineBrowser'
import { screenFreshness, screenValue, type SheetExtras } from '@/lib/sheetExport'

describe('crit damage', () => {
  it('is left out when the skill never crits', () => {
    expect(critMultiplierText({ critChance: 0, critMultiplier: 0 })).toBeNull()
    expect(critMultiplierText({ critChance: 12, critMultiplier: 2.5 })).toBe('×2.5')
    expect(critMultiplierText({ critChance: null, critMultiplier: 2 })).toBe('×2')
  })
})

describe('player words instead of developer text', () => {
  const extras: SheetExtras = { shareLink: null, dataRevision: '1.0.0@fe64d19', pobPin: 'fe64d19aa', engine: null, generatedAt: '2026-12-22T00:00:00Z' }

  it('the Sheet names versions without the pin', () => {
    expect(screenFreshness(extras)).toBe('Game data 1.0.0 · Not recalculated by Path of Building')
    expect(screenFreshness({ ...extras, engine: '0.27.0' })).toBe('Game data 1.0.0 · Path of Building 0.27.0')
  })

  it('a missing figure says why', () => {
    const f = { key: 'name', label: 'Name', provenance: 'missing', value: null, reason: 'a PoB code carries no character name' } as const
    expect(screenValue(f)).toBe('Not available: a PoB code carries no character name')
  })

  it('the line above the tabs', () => {
    expect(playerEngineLine({ engine: '0.27.0', tree: '1.0', on: true })).toBe('Calculator: Path of Building 0.27.0 · Passive tree 1.0')
    expect(playerEngineLine({ engine: '0.27.0', tree: '1.0', on: false })).toBe('Calculator off · Passive tree 1.0')
  })
})

describe('status word', () => {
  const row = (id: string) => DATA_STATUS.find((r) => r.id === id)!

  it('says Partial only where something a player uses is missing', () => {
    expect(stateWord({ ...row('link-import'), state: 'partial', gap: false })).toBeNull()
    expect(stateWord({ ...row('link-import'), state: 'stale' })).toBe(STATE_LABEL.stale)
    expect(row('builds').gap).toBe(BUILDS.some((b) => b.kind === 'guide' && b.inProgress))
    for (const id of ['paste-import', 'link-import', 'endgame-guides', 'campaign']) expect(stateWord(row(id))).not.toBe('Partial')
  })
})

describe('one-step progress bar', () => {
  it('stays an empty track until the step is done', () => {
    expect(gaugeModel(0, 1)).toMatchObject({ filled: 0, next: -1 })
    expect(gaugeModel(1, 1)).toMatchObject({ filled: 1, next: -1 })
    expect(gaugeModel(0, 2)).toMatchObject({ next: 0 })
  })
})

describe('gear verdict', () => {
  const report = (wasted: unknown[]) => ({ slots: [{ wasted }] }) as never

  it('does not deny wasted lines that the slots report', () => {
    expect(gearVerdict({ swaps: [], report: report([{}]) })).toBe('No line has a clearly better swap. Upgrade the lowest-graded slot next.')
    expect(gearVerdict({ swaps: [], report: report([]) })).toBe('No wasted lines. Upgrade the lowest-graded slot next.')
    expect(gearVerdict({ swaps: [{} as never], report: report([{}]) })).toContain('Fix the lines below first')
  })

  it("doesn't ask for an upgrade when the build's next step is nothing urgent (C10)", () => {
    expect(gearVerdict({ swaps: [], report: report([]) }, true)).toBe('No wasted lines. Nothing on your gear needs changing now.')
    expect(gearVerdict({ swaps: [], report: report([{}]) }, true)).not.toMatch(/Upgrade/)
  })
})

describe('roadmap text', () => {
  it('points at nothing that is hidden and carries no unverified note', () => {
    const text = JSON.stringify(roadmapSteps)
    expect(text).not.toContain('from the dashboard')
    expect(text).not.toContain('ranked strategy list')
    expect(JSON.stringify(roadmapSteps.find((s) => s.id === 'step-chain-expedition'))).not.toMatch(/unverified/i)
  })
})

describe('Back closes an open menu', () => {
  it('watches while open and stops on cleanup', () => {
    const made: { onclose: (() => void) | null; destroyed: boolean }[] = []
    class Watch {
      onclose: (() => void) | null = null
      destroyed = false
      constructor() {
        made.push(this)
      }
      destroy() {
        this.destroyed = true
      }
    }
    let closed = 0
    const stop = watchClose(() => closed++, Watch)
    made[0]!.onclose!()
    expect(closed).toBe(1)
    stop()
    expect(made[0]!.destroyed).toBe(true)
  })

  it('does nothing where the browser has no CloseWatcher', () => {
    expect(() => watchClose(() => {}, undefined)()).not.toThrow()
  })
})
