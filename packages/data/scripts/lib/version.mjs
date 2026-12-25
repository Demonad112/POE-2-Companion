/**
 * Write generated/version.json: the machine-readable data revision and export
 * date that @poe2/core's `readDataVersion` / `provenanceFor` stamp onto answers.
 * Called by every PoB-sourced builder; they all read the same vendor/pob2/PIN.json,
 * so whichever runs last writes the same file.
 *
 * Nothing here is stamped by hand except the game patch label. The commit, its date, the PoB
 * version and the tree version come from PIN.json; PoB's data carries no game patch
 * string (its tree is only "0_5"), so the patch label is the one reviewed constant.
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pin, pobCommit, pobCommitDate, pobCommitShort, pobSource } from './pob.mjs'

/**
 * The game patch the pinned PoB2 data was exported for. PoB's data carries no patch string (its tree is only "1_0"),
 * so this is the one reviewed label: `--game-patch <x.y.z>` (or POB2_GAME_PATCH) on any build script overrides the
 * default. Set the default to the patch PoB's changelog or the game's patch notes name for the pinned data, never a
 * guess. `writeDataVersion` refuses a patch that does not extend PoB's tree version ("1.0.0" is tree "1_0").
 */
export const DEFAULT_GAME_PATCH = '1.0.1'

const flagAt = process.argv.indexOf('--game-patch')
export const GAME_PATCH = (flagAt > 0 ? process.argv[flagAt + 1] : undefined) ?? process.env.POB2_GAME_PATCH ?? DEFAULT_GAME_PATCH
if (!/^\d+\.\d+(\.\d+)*[a-z]?$/.test(GAME_PATCH)) throw new Error(`--game-patch ${GAME_PATCH} is not a patch number like 1.0.0`)

/** Every artifact built from PoB's data; each is rebuilt by `npm run data:build`. */
export const POB_ARTIFACTS = ['mod-tiers.json', 'bases.json', 'pob-skills.json', 'skill-levels.json', 'soul-cores.json', 'monster-stats.json', 'passive-tree.json']

/** True when a game patch label belongs to PoB's tree version: "1.0.0" and "1.0" extend "1_0", "0.5.5" extends "0_5". */
export function patchMatchesTree(patch, treeVersion) {
  const tree = treeVersion.replace('_', '.')
  return patch === tree || patch.startsWith(`${tree}.`)
}

export function writeDataVersion(outDir, { artifacts = POB_ARTIFACTS } = {}) {
  if (!patchMatchesTree(GAME_PATCH, pin.latestTreeVersion)) {
    throw new Error(`game patch ${GAME_PATCH} does not match PoB's tree version ${pin.latestTreeVersion}: pass --game-patch or update DEFAULT_GAME_PATCH in lib/version.mjs`)
  }
  const version = {
    version: 1,
    dataRevision: `${GAME_PATCH}@${pobCommitShort}`,
    gameVersion: GAME_PATCH,
    extractedAt: pobCommitDate,
    source: pobSource,
    pobCommit,
    pobVersion: pin.manifestVersion,
    treeVersion: pin.latestTreeVersion,
    artifacts,
  }
  writeFileSync(join(outDir, 'version.json'), JSON.stringify(version, null, 2) + '\n')
  return version
}
