/**
 * Quest rewards for a code saved before PoB2 0.27.0.
 *
 * Those codes carry their rewards as Config inputs. 0.27.0 moved them onto the tree as quest-reward nodes and ignores
 * the inputs, so PoB's engine calculates an old code without them. Where the code's own totals count the rewards
 * (`questRewardFit`), they are written back as nodes, and a choice as a `<VariantOverride>`, before the engine runs.
 *
 * Each reward is matched to a node by what it grants, from the shipped tree; a reward no node grants is named, not
 * guessed. Pure: the rewritten code is for the engine only, the pasted one stays the character's.
 */

import type { PassiveTree, TreeNode } from '../tree/index.js'
import { hasQuestNodes, questRewardFit, savedQuestRewards } from './code-breakdowns.js'
import { decodePobExport, readPobSnapshotFromCode } from './export.js'
import { encodePobExport } from './item-edit.js'
import { pobToCharModel } from './to-model.js'

export interface QuestRewardPlan {
  /** `add`: write `nodes` into the code. `unclear`: the totals do not say, so nothing calculated from the code is shown. */
  verdict: 'unchanged' | 'add' | 'unclear'
  nodes: number[]
  overrides: { nodeId: number; effectId: number }[]
  /** Labels of rewards the code counts that the tree has no node for. */
  uncounted: string[]
}

const NOTHING: Omit<QuestRewardPlan, 'verdict'> = { nodes: [], overrides: [], uncounted: [] }

/** One reward's lines, order aside: 0.26.0 and the tree differ in case and in writing `Global`. */
const grant = (lines: readonly string[]) =>
  lines
    .map((l) => l.trim().toLowerCase().replace('global ', ''))
    .filter(Boolean)
    .sort()
    .join('\n')

export async function questRewardPlan(code: string, tree: PassiveTree): Promise<QuestRewardPlan> {
  const snap = await readPobSnapshotFromCode(code)
  const base = tree.characterBase
  const model = await pobToCharModel(code)
  const saved = base && !hasQuestNodes(model, tree) ? savedQuestRewards(snap, base) : []
  if (!saved.length) return { verdict: 'unchanged', ...NOTHING }
  const fit = questRewardFit(snap, model, tree)
  if (fit !== 'rewards') return { verdict: fit === 'none' ? 'unchanged' : 'unclear', ...NOTHING }

  const free: TreeNode[] = [...tree.allNodes()].filter((n) => n.isQuestReward).sort((a, b) => a.id - b.id)
  const plan: QuestRewardPlan = { verdict: 'add', nodes: [], overrides: [], uncounted: [] }
  for (const reward of saved) {
    const want = grant(reward.chosen.split('\n'))
    // Two rewards can grant the same lines (+30 Spirit), so a node is taken once.
    const at = free.findIndex((n) => (n.options.length ? n.options.some((o) => grant(o.stats) === want) : grant(n.stats) === want))
    if (at < 0) {
      plan.uncounted.push(reward.label)
      continue
    }
    const [node] = free.splice(at, 1) as [TreeNode]
    plan.nodes.push(node.id)
    const option = node.options.find((o) => grant(o.stats) === want)
    if (option) plan.overrides.push({ nodeId: node.id, effectId: option.effectId })
  }
  return plan
}

/** One `<Spec>`, self-closing or not. Attribute values are skipped whole: a title may hold `>` or `/`. */
const SPEC = /<Spec\b(?:"[^"]*"|[^>"/])*(?:\/>|>[\s\S]*?<\/Spec>)/g

/** The XML with the plan's nodes and picks on the active `<Spec>`. */
function addToSpec(xml: string, plan: QuestRewardPlan): string {
  const active = Number(/<Tree\b[^>]*\bactiveSpec="(\d+)"/.exec(xml)?.[1] ?? 1)
  const specs = [...xml.matchAll(SPEC)]
  const spec = specs[active - 1] ?? specs[0]
  if (!spec) return xml
  let next = spec[0]
    .replace(/\s*\/>$/, '></Spec>')
    .replace(/\bnodes="([^"]*)"/, (_, ids: string) => `nodes="${[ids, ...plan.nodes].filter(Boolean).join(',')}"`)
  const picks = plan.overrides.map((o) => `<VariantOverride nodeId="${o.nodeId}" effectId="${o.effectId}"/>`).join('')
  if (picks) {
    if (/<Overrides\s*\/>/.test(next)) next = next.replace(/<Overrides\s*\/>/, `<Overrides>${picks}</Overrides>`)
    else if (next.includes('<Overrides>')) next = next.replace('<Overrides>', `<Overrides>${picks}`)
    else next = next.replace('</Spec>', `<Overrides>${picks}</Overrides></Spec>`)
  }
  return xml.slice(0, spec.index) + next + xml.slice(spec.index + spec[0].length)
}

/** The code the engine should calculate: `code` itself unless the plan adds something. */
export async function withQuestRewards(code: string, plan: QuestRewardPlan): Promise<string> {
  if (plan.verdict !== 'add' || !plan.nodes.length) return code
  return encodePobExport(addToSpec(await decodePobExport(code), plan))
}
