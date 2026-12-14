/**
 * Rebuild mod-tiers.json from Path of Building 2's own item data, and write
 * bases.json alongside it.
 *
 * Output: generated/mod-tiers.json (same shape as build-mod-tiers.mjs writes)
 *         generated/bases.json     gear bases: type, defences, implicit, requirements
 *
 * ## Why a second builder
 *
 * build-mod-tiers.mjs reads RePoE-fork, which was unreachable when 0.5.5 shipped,
 * so the artifact it last wrote predates the patch. PoB exports the game's item
 * data itself, and its fork is vendored in this repo (vendor/pob2), so this reads
 * that instead.
 *
 * ## How it reads PoB
 *
 * Not by parsing Lua text. tools/pob2/export/{mods,bases}.lua load PoB headless
 * and dump the tables PoB itself uses (`data.itemMods.Item` / `.Jewel`,
 * `data.itemBases`); scripts/pob2/run.mjs runs them. The revision is the one in
 * vendor/pob2/PIN.json, so the build needs no PoB checkout and no POB2_DIR.
 *
 * ## What PoB does not carry: stat ids
 *
 * A PoB mod has its text, level, group and spawn weights, but not the internal
 * stat ids (`additional_strength`) that a character payload reports and that
 * item analysis joins on. They come, by mod id, from (in order):
 *
 *   1. RePoE-fork's game data (`mods.min.json`, `--repoe <file|url>`; default
 *      https://repoe-fork.github.io/poe2/mods.min.json), the same export of the
 *      game files build-mod-tiers.mjs reads;
 *   2. the existing artifact (a mod RePoE does not list).
 *
 * Every range is checked against the numbers in PoB's own text for that mod; a
 * source that disagrees is not used. A mod no source covers keeps `stats: []`
 * and is listed in `unresolvedStatIds`: never guessed. Core treats an empty
 * `stats` as "no stat id known" (the mod can be shown and tiered by text, not
 * joined on a stat id).
 *
 * ## What is kept as-is
 *
 * `displayOnly` (implicits, uniques, corrupted — shown, never tiered) lives in
 * other PoB files and is carried over unchanged. Base tags and item classes for
 * non-gear bases (currency and so on) are kept too; PoB's Bases/ only covers
 * equipment.
 *
 * Usage: node packages/data/scripts/build-mod-tiers-pob.mjs [--repoe <file|url>] [--game-patch <x.y.z>]
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pobExport, pobSource, pobCommitShort } from './lib/pob.mjs'
import { GAME_PATCH, writeDataVersion } from './lib/version.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, '..', 'generated')
const arg = (name) => {
  const i = process.argv.indexOf(name)
  return i > 0 ? process.argv[i + 1] : undefined
}
const REPOE_DEFAULT = 'https://repoe-fork.github.io/poe2/mods.min.json'
const repoeSource = arg('--repoe') ?? REPOE_DEFAULT

const previous = JSON.parse(readFileSync(join(outDir, 'mod-tiers.json'), 'utf8'))

/** RePoE-fork's mods (id -> { stats: [{ id, min, max }] }) and the game version it names, if it publishes one. */
async function loadRepoe(source) {
  const read = async (src) => {
    if (!/^https?:/.test(src)) return readFileSync(src, 'utf8')
    const r = await fetch(src)
    if (!r.ok) throw new Error(`${src} returned ${r.status}`)
    return r.text()
  }
  const mods = JSON.parse(await read(source))
  let version = null
  try {
    version = (await read(source.replace(/[^/]+$/, 'version.txt'))).trim() || null
  } catch {
    version = null
  }
  return { mods, version }
}
const repoe = await loadRepoe(repoeSource)
/** A RePoE mod's stats in the artifact's shape: [statId, min, max]. */
const repoeStats = (id) => repoe.mods[id]?.stats?.map((s) => [s.id, s.min, s.max])

// --- mods --------------------------------------------------------------------

/** Prefixes and suffixes of one exported mod table, in the shape the rest of this script uses. */
function affixes(table) {
  const out = {}
  for (const [id, m] of Object.entries(table)) {
    if (m.type !== 'Prefix' && m.type !== 'Suffix') continue
    out[id] = {
      t: m.type === 'Prefix' ? 'p' : 's',
      affix: m.affix || null,
      lines: m.lines,
      lvl: m.level ?? 0,
      g: m.group ?? null,
      spawn: m.weightKey.map((k, i) => [k, m.weightVal[i] ?? 0]),
    }
  }
  return out
}

const exportedMods = pobExport('mods')
const pobMods = { ...affixes(exportedMods.item), ...affixes(exportedMods.jewel) }

/** Numbers in display order: "+(5-8) to Strength" -> [5, 8]. */
const numbers = (text) => [...(text ?? '').matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]))

/**
 * Whether the carried-over stat ranges are the ones PoB's text shows. Compared
 * as multisets of absolute values: text order doesn't always follow stat order,
 * and "reduced" lines show a negative stat as a positive number.
 *
 * Stats are stored in internal units and displayed converted — regeneration per
 * minute shows per second (/60), leech and crit chance in permyriad show as a
 * percentage (/100), durations in ms as seconds (/1000) — so each ranged stat
 * may match at one of those scales. A stat with a single fixed value (a flag, or
 * "+3 to maximum Fortification" stored as 15) has no range to get wrong and is
 * not checked.
 */
const DISPLAY_SCALES = [1, 10, 60, 100, 1000]

/**
 * Mods whose text can't show their range, checked by hand: the fishing mods
 * roll an enum (which lure, which hook) and the text names the result, and the
 * rage-delay line's text shows one roll ("1 second") of a 1000-2000 ms range.
 */
const TEXT_CANNOT_SHOW_RANGE = new Set(['FishingLureType', 'FishingHookType', 'BerserkInfluenceRageLossDelay1'])
function rangesAgree(stats, lines) {
  const fromText = lines.flatMap(numbers).map(Math.abs)
  const ranged = stats.filter(([, min, max]) => min !== max)
  return ranged.every(([, min, max]) =>
    DISPLAY_SCALES.some((scale) => {
      const lo = Math.abs(min) / scale
      const hi = Math.abs(max) / scale
      // Display text rounds to two decimals: 8 per minute shows as 0.13.
      const near = (a, b) => Math.abs(a - b) <= 0.005 + 1e-9
      return fromText.some((n) => near(n, lo)) && fromText.some((n) => near(n, hi))
    }),
  )
}

const mods = {}
const unresolved = []
const mismatched = []
const noGroup = []
const statSource = { repoe: 0, previous: 0, none: 0 }
const changed = { group: [], level: [], spawn: [], stats: [] }
for (const [id, mod] of Object.entries(pobMods)) {
  const prior = previous.mods[id]
  if (!mod.g) {
    noGroup.push(id)
    continue
  }
  const agrees = (stats) => stats && (TEXT_CANNOT_SHOW_RANGE.has(id) || rangesAgree(stats, mod.lines))
  const fromRepoe = repoeStats(id)
  let stats = []
  if (fromRepoe?.length && agrees(fromRepoe)) {
    stats = fromRepoe
    statSource.repoe++
  } else if (prior?.stats?.length && agrees(prior.stats)) {
    stats = prior.stats
    statSource.previous++
  } else {
    if (fromRepoe?.length || prior?.stats?.length) mismatched.push({ id, stats: fromRepoe ?? prior.stats, text: mod.lines })
    unresolved.push(id)
    statSource.none++
  }
  if (prior) {
    if (prior.g !== mod.g) changed.group.push(`${id}: ${prior.g} -> ${mod.g}`)
    if (prior.lvl !== mod.lvl) changed.level.push(`${id}: ${prior.lvl} -> ${mod.lvl}`)
    if (JSON.stringify(prior.spawn) !== JSON.stringify(mod.spawn)) changed.spawn.push(id)
    if (JSON.stringify(prior.stats) !== JSON.stringify(stats)) changed.stats.push(id)
  }
  mods[id] = {
    g: mod.g,
    t: mod.t,
    lvl: mod.lvl,
    name: mod.affix,
    stats,
    // First line only, as before: consumers render `text` as one modifier line.
    text: mod.lines[0] ?? prior?.text ?? '',
    spawn: mod.spawn,
  }
}
const added = Object.keys(mods).filter((id) => !previous.mods[id])
const removed = Object.keys(previous.mods).filter((id) => !pobMods[id])

// --- bases -------------------------------------------------------------------

/** Item types that are not gear slots a replacement plan covers. */
const NOT_GEAR = new Set(['Flask', 'Charm', 'Jewel', 'Fishing Rod', 'Transcendent Limb'])

const baseTags = { ...previous.baseTags }
const baseClass = { ...previous.baseClass }
const bases = {}
const addedBases = []
const retagged = []
// One entry per display name: PoB's own default base for that name (tools/pob2/export/bases.lua de-duplicates).
const exportedBases = pobExport('bases')
for (const [name, b] of Object.entries(exportedBases.bases)) {
  const { type, tags } = b
  if (!type) continue
  if (!previous.baseTags[name]) addedBases.push(name)
  else if ([...previous.baseTags[name]].sort().join() !== [...tags].sort().join()) retagged.push(name)
  baseTags[name] = tags
  baseClass[name] = previous.baseClass[name] ?? type

  if (NOT_GEAR.has(type)) continue
  bases[name] = {
    type,
    subType: b.subType ?? null,
    // Spawn tags are in mod-tiers.json's baseTags, keyed by the same name.
    implicit: b.implicit ? b.implicit.split('\n') : [],
    armour: b.armour ?? null,
    weapon: b.weapon ?? null,
    req: b.req ?? {},
    // Hidden bases and ones the game never sells or drops are kept for lookup
    // but never suggested as something to buy.
    obtainable: !b.hidden && !tags.includes('not_for_sale'),
    // Every GGG metadata id sharing this name, PoB's default first (PoB 0.26+).
    ...(b.ids?.length > 1 ? { ids: b.ids } : {}),
  }
}

// --- write -------------------------------------------------------------------

if (noGroup.length) {
  console.error(`${noGroup.length} PoB prefix/suffix mods have no group, so no ladder: ${noGroup.slice(0, 20).join(', ')}`)
  process.exit(1)
}
if (mismatched.length) {
  console.error(`${mismatched.length} mods whose stat source disagrees with PoB's text (written with stats: [] and listed in unresolvedStatIds):`)
  for (const x of mismatched.slice(0, Number(process.env.SHOW ?? 20))) console.error(`  ${x.id}: ${JSON.stringify(x.stats)} vs ${JSON.stringify(x.text)}`)
}

const source = pobSource
const artifact = {
  version: 1,
  generatedFrom: [
    `${source} data.itemMods (Item, Jewel) and data.itemBases, via tools/pob2/export`,
    `stat ids from RePoE-fork ${repoe.version ?? '(no version.txt)'} (${repoeSource}), else carried over from the previous artifact; displayOnly carried over`,
  ],
  gameVersion: GAME_PATCH,
  note: previous.note,
  baseTags,
  baseClass,
  mods,
  /** Mod ids no source gave stat ids for (their `stats` is []). Never guessed: fill them from a newer source. */
  unresolvedStatIds: unresolved.sort(),
  displayOnly: previous.displayOnly,
}
const json = JSON.stringify(artifact)
writeFileSync(join(outDir, 'mod-tiers.json'), json)

const basesJson = JSON.stringify({
  version: 1,
  generatedFrom: `${source} data.itemBases, via tools/pob2/export`,
  gameVersion: GAME_PATCH,
  bases,
  /** Pre-1.0 base name -> its 1.0 name (PoB data.renamedBases), so an older item still resolves. */
  renamed: exportedBases.renamed ?? {},
})
writeFileSync(join(outDir, 'bases.json'), basesJson)
writeDataVersion(outDir)

// --- report ------------------------------------------------------------------
const size = (s) => `${(s.length / 1024).toFixed(0)} KB raw · ${(gzipSync(s, { level: 9 }).length / 1024).toFixed(0)} KB gzipped`
console.log(`PoB source          ${source} (${pobCommitShort}, data ${GAME_PATCH})`)
console.log(`PoB prefix/suffix   ${Object.keys(pobMods).length}`)
console.log(`kept                ${Object.keys(mods).length} (previously ${Object.keys(previous.mods).length})`)
console.log(`  added             ${added.length}`)
console.log(`  removed           ${removed.length}${removed.length ? `: ${removed.join(', ')}` : ''}`)
console.log(`  stat ids          ${statSource.repoe} RePoE, ${statSource.previous} previous artifact, ${statSource.none} unresolved`)
console.log(`  stats changed     ${changed.stats.length}`)
console.log(`  group changed     ${changed.group.length}`)
for (const c of changed.group.filter((c) => !c.startsWith('Jewel'))) console.log(`    ${c}`)
console.log(`  level changed     ${changed.level.length}`)
for (const c of changed.level) console.log(`    ${c}`)
console.log(`  spawn changed     ${changed.spawn.length} (${changed.spawn.filter((id) => !/jewel/i.test(id)).length} outside jewels)`)
console.log(`bases added         ${addedBases.length}${addedBases.length ? `: ${addedBases.join(', ')}` : ''}`)
console.log(`bases retagged      ${retagged.length}`)
console.log(`gear bases          ${Object.keys(bases).length} (${Object.values(bases).filter((b) => b.obtainable).length} obtainable)`)
console.log(`mod-tiers.json      ${size(json)}`)
console.log(`bases.json          ${size(basesJson)}`)
