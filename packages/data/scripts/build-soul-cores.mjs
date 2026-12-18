/**
 * The Limit of each Soul Core, for the gear audit's "socketed more than its limit" check.
 *
 * Output: generated/soul-cores.json
 *
 *   limits{}  item name (the socketed item's typeLine) -> how many copies count
 *
 * Read from PoB's loaded data (tools/pob2/export/soul-cores.lua, from Data/ModRunes.lua) at the pinned revision
 * (vendor/pob2/PIN.json). Cores PoB gives no limit are absent: they are unlimited, not unknown.
 *
 * Usage: npm run build:soul-cores -w @poe2/data
 */

import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pobCommit, pobCommitDate, pobExport } from './lib/pob.mjs'
import { writeDataVersion } from './lib/version.mjs'

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'generated')

const exported = pobExport('soul-cores')
const limits = {}
for (const name of Object.keys(exported.limits).sort()) limits[name] = exported.limits[name]

const out = {
  source: { repo: 'PathOfBuilding-PoE2', commit: pobCommit, license: 'MIT (Path of Building Community)', generatedAt: pobCommitDate },
  limits,
}
writeFileSync(join(outDir, 'soul-cores.json'), JSON.stringify(out))
writeDataVersion(outDir)
console.log(`soul-cores.json: ${Object.keys(limits).length} limited cores`)
