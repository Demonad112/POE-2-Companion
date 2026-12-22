/**
 * Batch 3: a code saved before PoB2 0.27.0 carries its quest rewards as Config inputs, which 0.27.0 ignores. The totals
 * saved in the code say whether the rewards are counted in it; only then are they written back as quest-reward nodes.
 *
 * Old codes are the originals in `pob2/poe2db-1-0`. "New with no rewards" is such a code carrying the totals PoB 0.27.0
 * itself gives it (`reference/<name>/oracle.json`). The codes are untrusted data: decoded and read, never executed.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { disabledChecks } from '../src/disabledChecks.js'
import { codeBreakdowns } from '../src/pob/code-breakdowns.js'
import { decodePobExport, readPobSnapshotFromCode } from '../src/pob/export.js'
import { encodePobExport } from '../src/pob/item-edit.js'
import { questRewardPlan, withQuestRewards } from '../src/pob/quest-rewards.js'
import { readPobSnapshot } from '../src/pob/snapshot.js'
import { pobToCharModel } from '../src/pob/to-model.js'
import { PassiveTree, type PassiveTreeData } from '../src/tree/index.js'

const read = (p: string) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8')
const original = (name: string) => read(`./pob2/poe2db-1-0/${name}.code.txt`).trim()
const tree = new PassiveTree(JSON.parse(read('../../data/generated/passive-tree.json')) as PassiveTreeData)

const SMITH = 'smith-of-kitava-shield-wall-99'
const ESSENCE = 'lich-essence-drain-96'
const ORACLE = 'oracle-detonate-dead-90'
const SHADOW = 'shadow-fire-trap-22'
const DESPAIR = 'lich-despair-96'

/** The nine stat rewards' nodes. */
const STAT_NODES = [34570, 46213, 17386, 49308, 14354, 49123, 9654, 48343, 55625]
const CHOICE_NODES = [22820, 52660, 61963, 30762, 61559, 7855, 64768]
const sorted = (ids: readonly number[]) => [...ids].sort((a, b) => a - b)

/** The code with its XML rewritten. */
async function edited(code: string, edit: (xml: string) => string): Promise<string> {
  return encodePobExport(edit(await decodePobExport(code)))
}

const withStats = (xml: string, stats: Record<string, unknown>) =>
  xml.replace(/<PlayerStat\b[^>]*\/>/g, (tag) => {
    const name = /\bstat="([^"]+)"/.exec(tag)![1]!
    return typeof stats[name] === 'number' ? `<PlayerStat stat="${name}" value="${stats[name]}"/>` : tag
  })

const newWithoutRewards = (name: string) => {
  const stats = (JSON.parse(read(`./reference/poe2db-${name}/oracle.json`)) as { export: { PlayerStat: Record<string, unknown> } }).export.PlayerStat
  return edited(original(name), (xml) => withStats(xml, stats))
}

describe('quest rewards of a code saved before PoB2 0.27.0', () => {
  it.each([SMITH, ESSENCE, ORACLE])('adds every stat and choice reward to %s', async (name) => {
    const plan = await questRewardPlan(original(name), tree)
    expect(plan.verdict).toBe('add')
    expect(sorted(plan.nodes)).toEqual(sorted([...STAT_NODES, ...CHOICE_NODES]))
    expect(sorted(plan.overrides.map((o) => o.nodeId))).toEqual(sorted(CHOICE_NODES))
    expect(plan.uncounted).toEqual([])
  })

  it('picks the effect id of the choice the code saved', async () => {
    const plan = await questRewardPlan(original(SMITH), tree)
    const effect = Object.fromEntries(plan.overrides.map((o) => [o.nodeId, o.effectId]))
    expect(effect).toEqual({ 22820: 53229, 52660: 51539, 61963: 53541, 30762: 24890, 61559: 37405, 7855: 47471, 64768: 37114 })
  })

  it('leaves out a stat reward whose input is false', async () => {
    const off = await edited(original(SMITH), (xml) => xml.replace(/(<ConfigSet\b[^>]*>)/, '$1<Input name="questAct 1ClearfellBeira" boolean="false"/>'))
    const plan = await questRewardPlan(off, tree)
    expect(plan.verdict).toBe('add')
    expect(plan.nodes).not.toContain(34570)
    expect(plan.nodes).toContain(17386)
    // Shadow's six switched off leave the three it kept.
    // Which of the two identical +30 Spirit nodes is taken makes no difference.
    const shadow = (await questRewardPlan(original(SHADOW), tree)).nodes
    expect(shadow).toHaveLength(3)
    expect(shadow).toEqual(expect.arrayContaining([34570, 17386]))
    expect([14354, 46213].filter((id) => shadow.includes(id))).toHaveLength(1)
  })

  it('names a picked reward that has no tree node', async () => {
    const code = await edited(original(SMITH), (xml) =>
      xml.replace(/(<ConfigSet\b[^>]*>)/, '$1<Input name="questInterlude 2QimahSeven Pillars" string="+5 to all Attributes"/>'),
    )
    expect((await questRewardPlan(code, tree)).uncounted).toEqual(['Interlude 2: Qimah'])
  })

  it('has nothing to add when every reward is switched off', async () => {
    expect(await questRewardPlan(original(DESPAIR), tree)).toEqual({ verdict: 'unchanged', nodes: [], overrides: [], uncounted: [] })
  })

  it('writes the nodes and picks into the active spec, and reads the result as a new code', async () => {
    const plan = await questRewardPlan(original(SMITH), tree)
    const restored = await withQuestRewards(original(SMITH), plan)
    const snap = readPobSnapshot(await decodePobExport(restored))
    const spec = snap.tree.specs[(snap.tree.activeSpec ?? 1) - 1]!
    expect(spec.nodes).toEqual(expect.arrayContaining(plan.nodes))
    expect(spec.variantOverrides).toEqual(plan.overrides)
    expect((await questRewardPlan(restored, tree)).verdict).toBe('unchanged')
  })

  it('leaves the code as it is when there is nothing to add', async () => {
    const code = original(DESPAIR)
    expect(await withQuestRewards(code, await questRewardPlan(code, tree))).toBe(code)
  })

  it.each([SMITH, ESSENCE, ORACLE, SHADOW])('leaves %s alone when its totals carry no rewards', async (name) => {
    expect((await questRewardPlan(await newWithoutRewards(name), tree)).verdict).toBe('unchanged')
  })

  it('is unclear when no total is reproduced either way', async () => {
    const code = await edited(original(SMITH), (xml) => xml.replace(/<PlayerStat\b[^>]*\/>/g, ''))
    expect((await questRewardPlan(code, tree)).verdict).toBe('unclear')
  })

  it('is unclear when a single total decides it, either way', async () => {
    // Smith is decided by Spirit and Evasion: without Evasion, one exact match is left.
    const noEvasion = (code: string) => edited(code, (xml) => xml.replace(/<PlayerStat stat="Evasion"[^>]*\/>/, ''))
    expect((await questRewardPlan(await noEvasion(original(SMITH)), tree)).verdict).toBe('unclear')
    expect((await questRewardPlan(await noEvasion(await newWithoutRewards(SMITH)), tree)).verdict).toBe('unclear')
  })

  it('is unclear when totals point both ways', async () => {
    // Smith's Spirit and Evasion only fit with the rewards; Life and Mana are set to what fits only without them.
    const code = await edited(original(SMITH), (xml) => withStats(xml, { Life: 2875, Mana: 551 }))
    expect((await questRewardPlan(code, tree)).verdict).toBe('unclear')
  })

  it.each([
    ['a spec', '<Spec title="Other > one" nodes="1"><URL>x</URL></Spec>'],
    ['a self-closing spec', '<Spec title="Empty" nodes="1"/>'],
  ])('adds to the active spec only, after %s', async (_name, other) => {
    const code = await edited(original(SMITH), (xml) => xml.replace('activeSpec="1"', 'activeSpec="2"').replace(/<Spec\b/, `${other}<Spec`))
    const plan = await questRewardPlan(code, tree)
    expect(plan.verdict).toBe('add')
    const snap = readPobSnapshot(await decodePobExport(await withQuestRewards(code, plan)))
    expect(snap.tree.specs[0]).toMatchObject({ nodes: [1], variantOverrides: [] })
    expect(snap.tree.specs[1]!.nodes).toEqual(expect.arrayContaining(plan.nodes))
    expect(snap.tree.specs[1]!.variantOverrides).toEqual(plan.overrides)
  })

  it('adds to an active spec written self-closing', async () => {
    const plan = await questRewardPlan(original(SMITH), tree)
    const bare = await edited(original(SMITH), (xml) => xml.replace(/<Spec\b[\s\S]*?<\/Spec>/, '<Spec nodes="1"/>'))
    const snap = readPobSnapshot(await decodePobExport(await withQuestRewards(bare, plan)))
    expect(snap.tree.specs[0]!.nodes).toEqual([1, ...plan.nodes])
    expect(snap.tree.specs[0]!.variantOverrides).toEqual(plan.overrides)
  })

  it('stops reading the rewards into the breakdowns of a code whose totals carry none', async () => {
    const code = await newWithoutRewards(ESSENCE)
    const cb = codeBreakdowns(await readPobSnapshotFromCode(code), await pobToCharModel(code), tree)!
    for (const stat of ['mana', 'spirit', 'fireResistance'] as const) expect(cb.checks.find((c) => c.stat === stat)).toMatchObject({ agrees: true })
  })
})

describe('an unclear code', () => {
  it('lists the engine as not run, and why', () => {
    const a = { capabilities: { newerLine: false, notYet: [] }, treeCheck: { status: 'ok', treeName: 'PassiveTree-1.0', declared: null, missing: [] }, newerLine: null }
    const [group] = disabledChecks(a as unknown as Parameters<typeof disabledChecks>[0], { kind: 'quest-rewards' })
    expect(group).toMatchObject({ key: 'engine' })
    expect(group!.reason).toContain('quest rewards')
  })
})
