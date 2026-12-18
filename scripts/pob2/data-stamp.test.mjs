// node --test: the generated data is stamped from vendor/pob2/PIN.json, never by hand (needs no Lua).
// A PoB bump that moves PIN.json without rebuilding the data (npm run build:pob -w @poe2/data) fails here.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pin, pobCommitShort, pobSource } from '../../packages/data/scripts/lib/pob.mjs';
import { GAME_PATCH, POB_ARTIFACTS, patchMatchesTree, writeDataVersion } from '../../packages/data/scripts/lib/version.mjs';
import { EXPORTS, ROOT, exportData } from './run.mjs';

const generated = (name) => join(ROOT, 'packages', 'data', 'generated', name);
const read = (name) => JSON.parse(readFileSync(generated(name), 'utf8'));

test('exportData rejects a name that has no exporter', () => {
  assert.deepEqual(EXPORTS, ['mods', 'bases', 'skills', 'skill-levels', 'soul-cores', 'monster-stats', 'tree', 'constants']);
  assert.throws(() => exportData('nope', 'luajit'), /unknown export "nope"/);
});

test('version.json is exactly what PIN.json produces', () => {
  const dir = mkdtempSync(join(tmpdir(), 'data-version-'));
  try {
    const written = writeDataVersion(dir);
    assert.deepEqual(read('version.json'), written);
    assert.equal(written.dataRevision, `${GAME_PATCH}@${pin.commit.slice(0, 7)}`);
    assert.equal(written.extractedAt, pin.commitDate.slice(0, 10));
    assert.equal(written.pobCommit, pin.commit);
    assert.equal(written.pobVersion, pin.manifestVersion);
    assert.equal(written.treeVersion, pin.latestTreeVersion);
    assert.deepEqual(written.artifacts, POB_ARTIFACTS);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('patchMatchesTree accepts a patch of the tree\'s line only', () => {
  assert.equal(patchMatchesTree('1.0.0', '1_0'), true);
  assert.equal(patchMatchesTree('1.0', '1_0'), true);
  assert.equal(patchMatchesTree('0.5.5', '0_5'), true);
  assert.equal(patchMatchesTree('1.0.0', '0_5'), false);
  assert.equal(patchMatchesTree('1.01.0', '1_0'), false);
});

test('the game patch label extends the tree version PoB ships', () => {
  assert.ok(GAME_PATCH.startsWith(`${pin.latestTreeVersion.replace('_', '.')}.`) || GAME_PATCH === pin.latestTreeVersion.replace('_', '.'));
});

test('every PoB-built artifact names the pinned commit', () => {
  assert.match(read('mod-tiers.json').generatedFrom[0], new RegExp(`^${pobSource} `));
  assert.match(read('bases.json').generatedFrom, new RegExp(`^${pobSource} `));
  assert.equal(read('pob-skills.json').source.commit, pin.commit);
  const tree = read('passive-tree.json');
  assert.equal(tree.treeName, `PassiveTree-${pin.latestTreeVersion.replace('_', '.')}@${pobCommitShort}`);
  assert.match(tree.generatedFrom, new RegExp(`^${pobSource} `));
});

test('monster-stats.json takes its per-level tables from PoB and its map levels from the sourced input', () => {
  const m = read('monster-stats.json');
  assert.match(m.generatedFrom, /^PathOfBuilding-PoE2@[0-9a-f]{7} Data\/Misc\.lua/);
  for (const key of ['life', 'physicalDamage', 'armour', 'evasion', 'accuracy', 'ailmentThreshold', 'poiseThreshold']) {
    assert.equal(Object.keys(m[key]).length, 100, key);
  }
  const src = JSON.parse(readFileSync(join(ROOT, 'packages', 'data', 'sources', 'monster-map-levels.json'), 'utf8'));
  for (const key of ['tiers', 'enemyLevels', 'mapLevels', 'mapsByLevel']) assert.deepEqual(m[key], src[key], key);
});
