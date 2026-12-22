/**
 * Batch 3: an edited copy of an old code (item builder) gets the same quest rewards as the pasted code, decided by the
 * pasted one, whose saved totals still describe its items. The code is untrusted data: decoded and read, never executed.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'

const { read, calculated } = vi.hoisted(() => ({ read: { file: null as unknown as (p: string) => string }, calculated: [] as string[] }))
read.file = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8')

vi.mock('@/lib/pobEngineBrowser', async (actual) => ({
  ...(await actual<typeof import('@/lib/pobEngineBrowser')>()),
  calcInBrowser: vi.fn(async (code: string) => {
    calculated.push(code)
    return {}
  }),
}))
vi.mock('@/lib/usePobEngine', () => ({ pickTransport: () => 'browser', POB_ENGINE_BASE: '' }))
vi.mock('@/lib/usePassiveTree', async () => {
  const { PassiveTree } = await import('@poe2/core')
  const tree = new PassiveTree(JSON.parse(read.file('../../../packages/data/generated/passive-tree.json')))
  return { loadPassiveTree: async () => tree }
})

const { decodePobExport, replaceSlotItem } = await import('@poe2/core')
const { calcEditedCode } = await import('@/lib/calcEditedCode')

const original = read.file('../../../packages/core/test/pob2/poe2db-1-0/smith-of-kitava-shield-wall-99.code.txt').trim()

describe('calcEditedCode on a code saved before PoB 0.27.0', () => {
  it('adds the pasted code’s quest rewards to the edited one', async () => {
    const edited = await replaceSlotItem(original, 'Helmet', 'Rarity: Rare\nTest\nRusted Greathelm')
    await calcEditedCode(original, edited, new AbortController().signal)
    const xml = await decodePobExport(calculated[0]!)
    expect(xml).toContain('<VariantOverride nodeId="22820" effectId="53229"/>')
    expect(xml).toContain('Rusted Greathelm')
  })
})
