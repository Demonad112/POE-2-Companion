/**
 * Build packages/data/generated/atlas-tree.json from poe2db's 1.0 Atlas skill tree JSON, then apply the
 * official post-snapshot node changes in packages/data/sources/atlas-tree-patches.json.
 *
 * Output matches the existing atlas-tree.json schema consumed by apps/web (useAtlasTree.ts,
 * PassiveTree, AtlasTreeMap, atlasTree.test.ts, endgameUpdate.test.ts).
 *
 * Usage:
 *   npm run build:atlas-tree -w @poe2/data
 *   node packages/data/scripts/build-atlas-tree.mjs [--input path/to/data_us.json]
 *   node packages/data/scripts/build-atlas-tree.mjs --reapply   # apply the patches to the committed artifact only
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SOURCE_URL = 'https://poe2db.tw/data/atlas-skill-tree/1.0/data_us.json'
const TREE_NAME = 'Atlas-1.0'
const USER_AGENT = 'POE-2-Companion/1.0 (https://github.com/Demonad112/POE-2-Companion; atlas-tree builder)'

const KIND = { normal: 0, notable: 1, keystone: 2, jewel: 3, start: 4 }

const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, '..', 'generated')
const outPath = join(outDir, 'atlas-tree.json')

const patchesPath = join(here, '..', 'sources', 'atlas-tree-patches.json')

/**
 * Apply sourced stat-line patches to built nodes. A patch is skipped when the node already has every `add`
 * line and none of the `remove` lines (the upstream source caught up). Anything else that doesn't match
 * exactly is an error, so a renamed node or reworded line is never patched silently.
 */
export function applyAtlasPatches(nodes, patches) {
  const applied = []
  for (const p of patches) {
    const node = nodes[p.node]
    if (!node || node.n !== p.name) throw new Error(`atlas patch ${p.patch}: node ${p.node} is not "${p.name}"`)
    const stats = node.s ?? []
    const hasAll = (lines) => lines.every((l) => stats.includes(l))
    const hasNone = (lines) => lines.every((l) => !stats.includes(l))
    if (hasAll(p.add) && hasNone(p.remove)) continue
    if (!hasAll(p.remove)) throw new Error(`atlas patch ${p.patch}: "${p.name}" no longer has the lines it removes`)
    node.s = [...stats.filter((l) => !p.remove.includes(l)), ...p.add.filter((l) => !stats.includes(l))]
    applied.push({ node: p.node, name: p.name, patch: p.patch, source: p.source })
  }
  return applied
}

function readPatches() {
  return JSON.parse(readFileSync(patchesPath, 'utf8')).patches ?? []
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isMain) await main()

async function main() {
if (process.argv.includes('--reapply')) {
  const artifact = JSON.parse(readFileSync(outPath, 'utf8'))
  const patches = readPatches()
  const applied = applyAtlasPatches(artifact.nodes, patches)
  const prior = (artifact.patches ?? []).filter((p) => !applied.some((a) => a.node === p.node && a.patch === p.patch))
  artifact.patches = [...prior, ...applied]
  writeFileSync(outPath, JSON.stringify(artifact))
  console.log(`reapplied ${applied.length} patch(es) to ${outPath}`)
  return
}

const inputIdx = process.argv.indexOf('--input')
const inputPath = inputIdx !== -1 ? process.argv[inputIdx + 1] : null

let raw
if (inputPath) {
  raw = JSON.parse(readFileSync(inputPath, 'utf8'))
} else {
  const res = await fetch(SOURCE_URL, {
    headers: {
      Accept: 'application/json',
      'User-Agent': USER_AGENT,
    },
  })
  if (!res.ok) {
    console.error(`Failed to fetch ${SOURCE_URL}: HTTP ${res.status} ${res.statusText}`)
    process.exit(1)
  }
  raw = await res.json()
}

if (!raw?.nodes || !raw?.groups || !raw?.constants) {
  console.error('Unexpected atlas skill tree payload: missing nodes, groups, or constants')
  process.exit(1)
}

const orbitRadii = raw.constants.orbitRadii ?? []
const skillsPerOrbit = raw.constants.skillsPerOrbit ?? []

function cleanStat(line) {
  return String(line)
    .replace(/<[^>]+>/g, '')
    .replace(/\[[^|\]]+\|([^\]]+)\]/g, '$1')
    .replace(/\[([^\]]+)\]/g, '$1')
    .trim()
}

function kindOf(n) {
  if (n.isKeystone) return KIND.keystone
  if (n.isNotable || /Notable/.test(n.id ?? '')) return KIND.notable
  return KIND.normal
}

function subtreeOf(rawId) {
  if (!rawId || /Start_?$/.test(rawId)) return undefined
  const m = rawId.match(
    /^(?:Atlas|White|Yellow|Red|Blue|Green)?([A-Za-z]+?)(?:Notable|Small|Keystone|Multichoice|Mastery|Generic)/,
  )
  if (m && m[1]) return m[1]
  const fallback = rawId.replace(/^(?:Atlas|White|Yellow|Red|Blue|Green)/, '').replace(/[_0-9]+$/, '')
  return fallback || undefined
}

const nodes = {
  0: { x: 0, y: 0, n: 'Atlas', k: KIND.start, g: 0 },
}
const byName = {}
let minX = 0
let maxX = 0
let minY = 0
let maxY = 0

const numericIds = Object.keys(raw.nodes)
  .filter((k) => /^\d+$/.test(k))
  .map((k) => Number(k))
  .sort((a, b) => a - b)

for (const id of numericIds) {
  const n = raw.nodes[String(id)]
  const grp = raw.groups[String(n.group)]
  if (!grp) continue

  const orbit = n.orbit ?? 0
  const orbitIndex = n.orbitIndex ?? 0
  const radius = orbitRadii[orbit] ?? 0
  const slots = skillsPerOrbit[orbit] ?? 1
  const angle = (2 * Math.PI * orbitIndex) / slots
  const x = Math.round(grp.x + radius * Math.sin(angle))
  const y = Math.round(grp.y - radius * Math.cos(angle))

  const name = typeof n.name === 'string' ? n.name : ''
  const entry = { x, y, n: name, k: kindOf(n), g: n.group ?? 0 }

  const stats = (n.stats ?? []).map(cleanStat).filter(Boolean)
  if (Array.isArray(n.variantEffects) && n.variantEffects.length > 0) {
    const variantLines = n.variantEffects.flatMap((v) => (v.stats ?? []).map(cleanStat).filter(Boolean))
    if (variantLines.length > 0) stats.push('\n' + variantLines.join('\n'))
  }
  if (stats.length > 0) entry.s = stats

  const t = subtreeOf(n.id)
  if (t) entry.t = t

  nodes[id] = entry

  if (name) {
    if (!byName[name]) byName[name] = []
    byName[name].push(id)
  }

  if (x < minX) minX = x
  if (x > maxX) maxX = x
  if (y < minY) minY = y
  if (y > maxY) maxY = y
}

// Undirected, de-duplicated edges
const keptIds = new Set(Object.keys(nodes).map(Number))
const adjacency = new Map([...keptIds].map((id) => [id, new Set()]))

function link(a, b) {
  if (a === b || !keptIds.has(a) || !keptIds.has(b)) return
  adjacency.get(a).add(b)
  adjacency.get(b).add(a)
}

if (raw.nodes.root) {
  for (const outId of raw.nodes.root.out ?? []) link(0, Number(outId))
}

for (const id of numericIds) {
  const n = raw.nodes[String(id)]
  for (const c of n.connections ?? []) link(id, Number(c.id))
  for (const outId of n.out ?? []) link(id, Number(outId))
  for (const inId of n.in ?? []) link(id, Number(inId))
}

const edges = []
for (const a of [...adjacency.keys()].sort((p, q) => p - q)) {
  for (const b of [...adjacency.get(a)].sort((p, q) => p - q)) {
    if (a < b) edges.push(a, b)
  }
}

const patchesApplied = applyAtlasPatches(nodes, readPatches())

const extent = { minX, maxX, minY, maxY }
const artifact = {
  version: 1,
  treeName: TREE_NAME,
  generatedFrom: SOURCE_URL,
  nodeCount: Object.keys(nodes).length,
  edgeCount: edges.length / 2,
  extent,
  mainExtent: extent,
  classStarts: {},
  ascendancies: [],
  edges,
  nodes,
  byName,
  patches: patchesApplied,
}

mkdirSync(outDir, { recursive: true })
const json = JSON.stringify(artifact)
writeFileSync(outPath, json)

console.log(`source  ${SOURCE_URL}`)
console.log(`tree    ${TREE_NAME}`)
console.log(`nodes   ${artifact.nodeCount}`)
console.log(`edges   ${artifact.edgeCount}`)
console.log(`extent  x ${minX}..${maxX}  y ${minY}..${maxY}`)
console.log(`size    ${(json.length / 1024).toFixed(1)} KB raw · ${(gzipSync(json, { level: 9 }).length / 1024).toFixed(1)} KB gzipped`)
console.log(`patches ${patchesApplied.map((p) => `${p.name} (${p.patch})`).join(', ') || 'none'}`)
console.log(`written ${outPath}`)
}
