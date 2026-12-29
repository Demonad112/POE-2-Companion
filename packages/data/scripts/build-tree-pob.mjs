/**
 * Build the slim passive-tree artifact shipped to the web app from Path of Building 2's own tree.
 *
 * Output: generated/passive-tree.json, the SAME shape build-tree.mjs writes (short node keys, undirected
 * edge list, kinds, ascendancy tags), so `PassiveTree` and the renderer do not change. Closes DATA-1: the tree is now
 * the one PoB loads for a new build (`main.tree[latestTreeVersion]`, pinned in vendor/pob2/PIN.json), so a PoB code's
 * allocated nodes always resolve and a PoB bump refreshes the tree with the rest of the data.
 *
 * ## How it reads PoB
 *
 * tools/pob2/export/tree.lua loads PoB headless and dumps its processed tree (positions, node types, stats,
 * ascendancy names, connections); scripts/pob2/run.mjs runs it. No POB2_DIR, no source file outside this repo.
 *
 * ## What this script decides
 *
 * - **Decorative nodes are dropped.** PoB types mastery art and background pieces `OnlyImage`; they have no stats,
 *   can't be allocated, and PoB itself draws no edge to them. The previous source listed them as ordinary nodes.
 * - **Edges are undirected and de-duplicated**, as before. PoB stores them directed. An edge to a dropped node, to an
 *   id PoB's own tree does not contain, or from a node to itself is not written; the counts are printed.
 * - **Kinds:** class start (PoB `ClassStart`), jewel socket (PoB `Socket`, so the Sinister sockets and Zarokh's Gift
 *   count), keystone, notable, otherwise normal. An ascendancy's own start node is `c: 1`, as before.
 * - **Ascendancy** is PoB's `ascendancyName`, not an icon-folder guess.
 * - **Classes come from PoB's `tree.classes`**: `classes` lists every class with its start node and ascendancies, and
 *   `classStarts` labels each start node with the first class (PoB's order) that starts there, checked against the
 *   node's own `classesStart`. Two classes share a start node in PoE2, so PoB lists both names there.
 *
 * - **`characterBase`** (CP-5): PoB's character base values and quest rewards, from tools/pob2/export/constants.lua.
 *   They ride with the tree because a code's per-stat breakdown (core `pob/code-breakdowns.ts`) needs both at once:
 *   the tree's node lines and the base every character starts from. Read from the vendored PoB, never typed in.
 *
 * Usage: npm run build:tree:pob -w @poe2/data
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pin, pobCommitShort, pobExport, pobSource } from './lib/pob.mjs'
import { writeDataVersion } from './lib/version.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, '..', 'generated')
const outPath = join(outDir, 'passive-tree.json')

/** Node kinds, ordered by visual weight. */
const KIND = { normal: 0, notable: 1, keystone: 2, jewel: 3, start: 4 }

const tree = pobExport('tree')
const constants = pobExport('constants')
const legacyQuests = JSON.parse(readFileSync(fileURLToPath(new URL('../sources/quest-rewards-legacy.json', import.meta.url)), 'utf8'))

// --- classes and their start nodes ----------------------------------------------
// From PoB's own `tree.classes` (tools/pob2/export/tree.lua), never a hand table. In PoE2 two classes share each start
// node (1.0: Warrior/Duelist, Ranger/Huntress, ...). The label a start node keeps is the first class, by PoB's class
// order, that starts there: the six labels the site already used are kept that way, and a class that brings a new
// start node gets it. Every class keeps its own entry in `classes`.
const classes = tree.classes
  .filter((c) => typeof c.name === 'string' && typeof c.startNodeId === 'number')
  .map((c) => ({ name: c.name, startNodeId: c.startNodeId, ascendancies: c.ascendancies.map((a) => a.name).filter((n) => typeof n === 'string') }))
const CLASS_STARTS = {}
for (const c of [...tree.classes].sort((a, b) => (a.integerId ?? 0) - (b.integerId ?? 0))) {
  if (typeof c.startNodeId === 'number' && !(c.startNodeId in CLASS_STARTS)) CLASS_STARTS[c.startNodeId] = c.name
}
const pobStarts = new Map(tree.nodes.filter((n) => n.type === 'ClassStart').map((n) => [n.id, n]))
const unlabelled = [...pobStarts.keys()].filter((id) => !(id in CLASS_STARTS))
const mislabelled = Object.entries(CLASS_STARTS).filter(([id, label]) => !pobStarts.get(Number(id))?.classesStart?.includes(label))
if (!classes.length || unlabelled.length || mislabelled.length) {
  console.error("PoB's tree.classes do not match its class start nodes:")
  for (const id of unlabelled) console.error(`  node ${id} (${pobStarts.get(id).classesStart?.join(' / ')}) starts no class in tree.classes`)
  for (const [id, label] of mislabelled) console.error(`  node ${id}: "${label}" is not among ${pobStarts.get(Number(id))?.classesStart?.join(' / ') ?? 'its class starts'}`)
  process.exit(1)
}

// --- nodes -------------------------------------------------------------------
const kept = tree.nodes.filter((n) => !n.isOnlyImage && n.x !== undefined && n.y !== undefined)
const decorative = tree.nodes.length - kept.length
const keptIds = new Set(kept.map((n) => n.id))

function kindOf(n) {
  if (n.type === 'ClassStart') return KIND.start
  if (n.type === 'Socket') return KIND.jewel
  if (n.type === 'Keystone') return KIND.keystone
  if (n.type === 'Notable') return KIND.notable
  return KIND.normal
}

const nodes = {}
const ascendancies = new Set()
let minX = Infinity
let maxX = -Infinity
let minY = Infinity
let maxY = -Infinity
// The main tree's own extent, excluding the peripheral ascendancy wheels: the renderer frames against this.
let mainMinX = Infinity
let mainMaxX = -Infinity
let mainMinY = Infinity
let mainMaxY = -Infinity

for (const n of kept) {
  const x = Math.round(n.x)
  const y = Math.round(n.y)
  const entry = { x, y, n: n.name ?? '', k: kindOf(n), g: n.group ?? 0 }
  const stats = (n.stats ?? []).filter((s) => typeof s === 'string' && s.length)
  if (stats.length) entry.s = stats
  if (n.ascendancyName) {
    entry.a = n.ascendancyName
    ascendancies.add(n.ascendancyName)
  }
  // The ascendancy's own start node, e.g. "Deadeye".
  if (n.isAscendancyStart) entry.c = 1
  // A quest-reward node (PoB2 0.27.0+): allocated for free, replaces the Config tab's quest rewards.
  if (n.isQuestReward) entry.q = 1
  // A choice reward's options: the effect id a code saves in <VariantOverride>, and what that pick gives.
  if (n.options) entry.o = n.options.map((o) => ({ e: o.effectId, s: o.stats }))
  // Other stats for some classes or ascendancies, by the name PoB switches on. A variant with the default's lines is left
  // out. Sorted: Lua's key order isn't fixed.
  const variants = Object.entries(n.variants ?? {})
    .map(([name, s]) => [name, Array.isArray(s) ? s : []])
    .filter(([, s]) => s.join('\n') !== stats.join('\n'))
    .sort(([a], [b]) => a.localeCompare(b))
  if (variants.length) entry.v = Object.fromEntries(variants)
  // Their names, where PoB renames the node too (it can rename one and keep its stats).
  const names = Object.entries(n.variantNames ?? {})
    .filter(([, name]) => name !== entry.n)
    .sort(([a], [b]) => a.localeCompare(b))
  if (names.length) entry.vn = Object.fromEntries(names)
  nodes[n.id] = entry

  if (x < minX) minX = x
  if (x > maxX) maxX = x
  if (y < minY) minY = y
  if (y > maxY) maxY = y
  if (!n.ascendancyName) {
    if (x < mainMinX) mainMinX = x
    if (x > mainMaxX) mainMaxX = x
    if (y < mainMinY) mainMinY = y
    if (y > mainMaxY) mainMaxY = y
  }
}

// --- undirected edge set -----------------------------------------------------
const adjacency = new Map(kept.map((n) => [n.id, new Set()]))
const dropped = { selfLoop: 0, toDecorative: 0, unknownId: 0 }
const allIds = new Set(tree.nodes.map((n) => n.id))
for (const n of kept) {
  for (const other of n.connections) {
    if (other === n.id) dropped.selfLoop++
    else if (!keptIds.has(other)) dropped[allIds.has(other) ? 'toDecorative' : 'unknownId']++
    else {
      adjacency.get(n.id).add(other)
      adjacency.get(other).add(n.id)
    }
  }
}

const edges = []
for (const a of [...adjacency.keys()].sort((p, q) => p - q)) {
  for (const b of [...adjacency.get(a)].sort((p, q) => p - q)) {
    if (a < b) edges.push(a, b)
  }
}

const artifact = {
  version: 1,
  treeName: `PassiveTree-${pin.latestTreeVersion.replace('_', '.')}@${pobCommitShort}`,
  generatedFrom: `${pobSource} passive tree ${pin.latestTreeVersion} (main.tree[latestTreeVersion]), via tools/pob2/export/tree.lua`,
  nodeCount: Object.keys(nodes).length,
  edgeCount: edges.length / 2,
  extent: { minX, maxX, minY, maxY },
  /** Excludes the peripheral ascendancy wheels. Frame against this. */
  mainExtent: { minX: mainMinX, maxX: mainMaxX, minY: mainMinY, maxY: mainMaxY },
  classStarts: CLASS_STARTS,
  /** Every class PoB's tree defines, its start node and its ascendancies' names (tree.classes). */
  classes,
  ascendancies: [...ascendancies].sort(),
  kinds: KIND,
  /** Flat pairs: [a0, b0, a1, b1, ...]. Undirected, de-duplicated. */
  edges,
  nodes,
  /** PoB's character base values and quest rewards (tools/pob2/export/constants.lua). */
  characterBase: {
    life: constants.life,
    mana: constants.mana,
    spirit: constants.spirit,
    evasion: constants.evasion,
    resistance: constants.resistance,
    questRewards: constants.questRewards,
    /** Config-tab quest rewards of PoB2 0.26.0 and earlier (sources/quest-rewards-legacy.json), for codes saved before 0.27.0. */
    legacyQuestRewards: legacyQuests.questRewards,
  },
}

mkdirSync(outDir, { recursive: true })
const json = JSON.stringify(artifact)
writeFileSync(outPath, json)
writeDataVersion(outDir)

const kinds = (k) => Object.values(nodes).filter((n) => n.k === k).length
console.log(`source       ${artifact.generatedFrom}`)
console.log(`tree         ${artifact.treeName}`)
console.log(`nodes        ${artifact.nodeCount} (${decorative} decorative OnlyImage nodes dropped)`)
console.log(`edges        ${artifact.edgeCount} undirected; dropped ${dropped.selfLoop} self-loop, ${dropped.toDecorative} to decorative nodes, ${dropped.unknownId} to ids PoB's tree lacks`)
console.log(`ascendancy   ${Object.values(nodes).filter((n) => n.a).length} nodes across ${artifact.ascendancies.length} ascendancies`)
console.log(`notables     ${kinds(KIND.notable)}`)
console.log(`keystones    ${kinds(KIND.keystone)}`)
console.log(`jewels       ${kinds(KIND.jewel)}`)
console.log(`base         ${artifact.characterBase.questRewards.length} quest rewards (${artifact.characterBase.legacyQuestRewards.length} legacy), ${Object.values(nodes).filter((n) => n.q).length} quest nodes; life ${constants.life.perLevel}/level + ${constants.life.base}`)
console.log(`extent       x ${minX}..${maxX}  y ${minY}..${maxY}`)
console.log(`size         ${(json.length / 1024).toFixed(0)} KB raw · ${(gzipSync(json, { level: 9 }).length / 1024).toFixed(0)} KB gzipped`)
console.log(`written      ${outPath}`)
