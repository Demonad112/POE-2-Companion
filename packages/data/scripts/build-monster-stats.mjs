/**
 * Build generated/monster-stats.json.
 *
 * The per-level monster tables come from Path of Building 2 (Data/Misc.lua:6-15, "From DefaultMonsterStats.dat"),
 * dumped by tools/pob2/export/monster-stats.lua at the revision in vendor/pob2/PIN.json:
 *
 *   life, physicalDamage   monsterLifeTable, monsterDamageTable (read by core's damage axis and content headroom)
 *   armour, evasion, accuracy, ailmentThreshold, poiseThreshold   the other DefaultMonsterStats columns PoB carries
 *
 * Each is keyed by monster level ("1".."100"). The map-level part (`tiers`, `enemyLevels`, `mapLevels`,
 * `mapsByLevel`, `limitation`) has no PoB source: it is read unchanged from the committed, sourced input
 * packages/data/sources/monster-map-levels.json.
 *
 * Usage: node packages/data/scripts/build-monster-stats.mjs (part of npm run data:build)
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pobExport, pobSource } from './lib/pob.mjs'
import { writeDataVersion } from './lib/version.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, '..', 'generated')
const mapLevels = JSON.parse(readFileSync(join(here, '..', 'sources', 'monster-map-levels.json'), 'utf8'))

const { tables } = pobExport('monster-stats')
const byLevel = (name) => {
  const t = tables[name]
  if (!t || !Object.keys(t).length) throw new Error(`monster-stats export has no ${name}`)
  return Object.fromEntries(Object.keys(t).map(Number).sort((a, b) => a - b).map((lvl) => [String(lvl), t[lvl]]))
}

const out = {
  version: 1,
  generatedFrom: `${pobSource} Data/Misc.lua (monster tables) via tools/pob2/export/monster-stats.lua; map levels from packages/data/sources/monster-map-levels.json (${mapLevels.generatedFrom})`,
  limitation: mapLevels.limitation,
  physicalDamage: byLevel('monsterDamageTable'),
  life: byLevel('monsterLifeTable'),
  armour: byLevel('monsterArmourTable'),
  evasion: byLevel('monsterEvasionTable'),
  accuracy: byLevel('monsterAccuracyTable'),
  ailmentThreshold: byLevel('monsterAilmentThresholdTable'),
  poiseThreshold: byLevel('monsterPoiseThresholdTable'),
  tiers: mapLevels.tiers,
  enemyLevels: mapLevels.enemyLevels,
  mapLevels: mapLevels.mapLevels,
  mapsByLevel: mapLevels.mapsByLevel,
}
writeFileSync(join(outDir, 'monster-stats.json'), JSON.stringify(out))
writeDataVersion(outDir)
console.log(`monster-stats.json: ${Object.keys(out.life).length} levels, ${out.tiers.length} tiers`)
