/** C2: on a stale tree, nothing reads a passive's lines as this character's. */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { analyzeCharacter } from '../src/analyze.js'
import { pobToCharModel } from '../src/pob/to-model.js'
import { PassiveTree, type PassiveTreeData } from '../src/tree/index.js'

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const data = JSON.parse(readFileSync(here('../../data/generated/passive-tree.json'), 'utf8')) as PassiveTreeData
const code = readFileSync(here('./reference/poe2db-smith-of-kitava-shield-wall-99/code.txt'), 'utf8').trim()

/** The reference tree with one allocated node granting an immunity no gear could name. */
async function run(declared: string | null) {
  const model = await pobToCharModel(code)
  if (declared) model.passiveTreeName = declared
  const id = model.passiveSelection![0]!
  const nodes = { ...data.nodes, [id]: { ...data.nodes[id]!, n: 'Planted', s: ['Immune to Freeze', '500% increased maximum Life'] } }
  return analyzeCharacter(model, { source: 'pob-export', tree: new PassiveTree({ ...data, nodes }) })
}
const treeSources = (a: Awaited<ReturnType<typeof run>>) => a.ailments.flatMap((x) => (x.status === 'immune' ? x.sources : [])).filter((s) => s.itemName === 'Planted')

describe('a stale passive tree', () => {
  it('a current tree credits the node', async () => {
    const a = await run(null)
    expect(a.treeCheck.status).toBe('current')
    expect(treeSources(a).length).toBeGreaterThan(0)
    expect(a.model.breakdowns && JSON.stringify(a.model.breakdowns)).toContain('Planted')
  })

  it('a stale one credits nothing to it', async () => {
    const a = await run('PassiveTree-1.1')
    expect(a.treeCheck.status).toBe('stale')
    expect(treeSources(a)).toEqual([])
    expect(JSON.stringify(a.model.breakdowns)).not.toContain('Planted')
  })
})
