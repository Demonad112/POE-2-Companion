/**
 * Rebuild mod-tiers.json from Path of Building 2's own item data, and write
 * bases.json alongside it.
 *
 * Output: generated/mod-tiers.json (same shape as build-mod-tiers.mjs writes)
 *         generated/bases.json     gear bases: type, defences, implicit, requirements
 *
 * PoB2 (vendored in vendor/pob2, pinned by PIN.json) is the only source.
 *
 * ## How it reads PoB
 *
 * Not by parsing Lua text. tools/pob2/export/{mods,bases}.lua load PoB headless
 * and dump the tables PoB itself uses (`data.itemMods.Item` / `.Jewel`,
 * `data.itemBases`); scripts/pob2/run.mjs runs them. The revision is the one in
 * vendor/pob2/PIN.json, so the build needs no PoB checkout and no POB2_DIR.
 *
 * ## Stat ids, from PoB alone
 *
 * A PoB mod has its text and `tradeHashes`, not the internal stat ids
 * (`additional_strength`) that a character payload reports and that item
 * analysis joins on. tools/pob2/export/mod_stats.lua works them out from the
 * pinned PoB2 files: each trade hash is reversed through PoB's own HashStats()
 * over Data/StatDescriptions/stat_descriptions.lua, the matching wording's
 * value handlers are undone to get stored ranges, and the result is rendered
 * back through PoB's StatDescriber and compared with the mod's text. No network,
 * no other source, no carry-over, so a rebuild from PIN.json is reproducible.
 *
 * A mod that can't be worked out (the text rounds, a flag the text doesn't
 * show, a hidden stat) keeps `stats: []` and is listed in `unresolvedStatIds`,
 * with the exporter's reason printed: never guessed. Core treats an empty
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
 * Usage: node packages/data/scripts/build-mod-tiers-pob.mjs [--game-patch <x.y.z>]
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pobExport, pobSource, pobCommitShort } from './lib/pob.mjs'
import { GAME_PATCH, writeDataVersion } from './lib/version.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, '..', 'generated')
const previous = JSON.parse(readFileSync(join(outDir, 'mod-tiers.json'), 'utf8'))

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
      stats: m.stats ?? null,
      why: m.statsUnresolved ?? null,
    }
  }
  return out
}

const exportedMods = pobExport('mods')
const pobMods = { ...affixes(exportedMods.item), ...affixes(exportedMods.jewel) }

/**
 * Mods whose text shows one roll of a ranged stat (or names an enum value), so
 * the text can't give the range; checked by hand. The fishing mods roll which
 * lure or hook, and the rage-delay line shows "1 second" of a 1000-2000 ms roll.
 */
const TEXT_SHOWS_ONE_ROLL = new Set(['FishingLureType', 'FishingHookType', 'BerserkInfluenceRageLossDelay1'])

const mods = {}
const unresolved = []
const noGroup = []
const statSource = { pob: 0, none: 0 }
const changed = { group: [], level: [], spawn: [], stats: [] }
for (const [id, mod] of Object.entries(pobMods)) {
  const prior = previous.mods[id]
  if (!mod.g) {
    noGroup.push(id)
    continue
  }
  let stats = mod.stats ?? []
  if (TEXT_SHOWS_ONE_ROLL.has(id)) {
    stats = []
    mod.why = 'the text shows one roll of the range'
  }
  if (stats.length) statSource.pob++
  else {
    unresolved.push({ id, why: mod.why ?? 'not exported' })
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

/**
 * `baseClass` holds the game's item classes, which PoB's types matched until 0.28.0 renamed these. Without the map a
 * base PoB adds later would get PoB's name and core would not know its slot.
 */
const CLASS_OF_TYPE = { 'Tower Shield': 'Shield', 'Crest Shield': 'Shield', Targe: 'Shield', Quarterstaff: 'Warstaff' }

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
  baseClass[name] = CLASS_OF_TYPE[type] ?? previous.baseClass[name] ?? type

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

// The text matcher looks up the raw base name, including names from older builds.
const renamed = exportedBases.renamed ?? {}
for (const [oldName, name] of Object.entries(renamed)) {
  const base = exportedBases.bases[name]
  if (!base?.type) throw new Error(`PoB base alias ${oldName} points to missing base ${name}`)
  baseTags[oldName] = baseTags[name]
  baseClass[oldName] = baseClass[name]
}

// --- write -------------------------------------------------------------------

if (noGroup.length) {
  console.error(`${noGroup.length} PoB prefix/suffix mods have no group, so no ladder: ${noGroup.slice(0, 20).join(', ')}`)
  process.exit(1)
}
const source = pobSource
const artifact = {
  version: 1,
  generatedFrom: [
    `${source} data.itemMods (Item, Jewel) and data.itemBases, via tools/pob2/export`,
    `stat ids from ${source} tradeHashes and Data/StatDescriptions, via tools/pob2/export/mod_stats.lua; displayOnly carried over`,
  ],
  gameVersion: GAME_PATCH,
  note: previous.note,
  baseTags,
  baseClass,
  mods,
  /** Mod ids whose stat ids PoB's data doesn't determine (their `stats` is []). Never guessed. */
  unresolvedStatIds: unresolved.map((u) => u.id).sort(),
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
  renamed,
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
console.log(`  stat ids          ${statSource.pob} from PoB, ${statSource.none} unresolved`)
for (const u of unresolved) console.log(`    ${u.id}: ${u.why}`)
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
