import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { diffAgainstPin, hashFiles, isVendored, latestTreeVersion, manifestVersion, syncUpToDate, walk } from './lib.mjs';

test('isVendored keeps the calc subset and drops art and binaries', () => {
  for (const p of [
    'src/Launch.lua', 'src/Modules/Build.lua', 'src/Classes/Item.lua', 'src/Data/Skills/act_str.lua',
    'src/Data/ModCache.lua', 'src/TreeData/0_5/tree.lua', 'src/TreeData/legion/tree-legion.lua',
    'runtime/lua/dkjson.lua', 'runtime/lua/sha1/init.lua', 'manifest.xml', 'changelog.txt', 'LICENSE.md',
  ]) assert.equal(isVendored(p), true, p);
  for (const p of [
    'src/Assets/x.png', 'src/Data/Foo.dds.zst', 'src/Data/Bar.json', 'src/TreeData/0_5/skills.png',
    'src/TreeData/0_5/other.lua', 'src/TreeData/legion/x.jpg', 'src/Export/a.lua', 'runtime/SimpleGraphic.dll',
    'runtime/Path{space}.exe', 'README.md', 'src/sub/x.lua', 'spec/a.lua', 'tests/b.lua',
  ]) assert.equal(isVendored(p), false, p);
});

test('manifestVersion and latestTreeVersion parse PoB sources', () => {
  assert.equal(manifestVersion('<PoBVersion>\n\t<Version number="0.23.1" />'), '0.23.1');
  assert.equal(latestTreeVersion('treeVersionList = { "0_1", "0_2", "0_5" }\nx = {"9"}'), '0_5');
  assert.equal(latestTreeVersion('nothing'), null);
});

test('diffAgainstPin reports mismatched, missing and extra files', () => {
  const d = mkdtempSync(join(tmpdir(), 'pob2-test-'));
  try {
    mkdirSync(join(d, 'src'), { recursive: true });
    writeFileSync(join(d, 'src/a.lua'), 'a');
    writeFileSync(join(d, 'src/b.lua'), 'b');
    const pin = { files: hashFiles(d, walk(d)) };
    writeFileSync(join(d, 'PIN.json'), '{}');
    assert.deepEqual(diffAgainstPin(d, pin), { mismatched: [], missing: [], extra: [] });
    writeFileSync(join(d, 'src/a.lua'), 'changed');
    rmSync(join(d, 'src/b.lua'));
    writeFileSync(join(d, 'src/c.lua'), 'c');
    assert.deepEqual(diffAgainstPin(d, pin), { mismatched: ['src/a.lua'], missing: ['src/b.lua'], extra: ['src/c.lua'] });
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('vendor/pob2 matches its PIN once synced (verify.mjs), and PIN.json alone is well-formed', () => {
  // Only PIN.json is committed; vendor/pob2 is fetched by npm run pob2:sync. Unsynced, verify must say so and fail.
  const vendor = fileURLToPath(new URL('../../vendor/pob2/', import.meta.url));
  const pin = JSON.parse(readFileSync(join(vendor, 'PIN.json'), 'utf8'));
  assert.match(pin.commit, /^[0-9a-f]{40}$/);
  assert.ok(Object.keys(pin.files).length > 500);
  assert.ok(Object.keys(pin.files).every(isVendored));
  const synced = walk(vendor).some((r) => r !== 'PIN.json');
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./verify.mjs', import.meta.url))], { encoding: 'utf8' });
  if (synced) {
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /pob2:verify ok/);
  } else {
    assert.equal(r.status, 1);
    assert.match(r.stderr, /missing/);
  }
});

const IMAGE = `example.invalid/pob-tests@sha256:${'a'.repeat(64)}`;
const COMMIT = 'b'.repeat(40);

/** A throwaway vendor dir whose PIN.json matches its files, like a finished pob2:sync. */
function fakeVendor() {
  const d = mkdtempSync(join(tmpdir(), 'pob2-sync-test-'));
  mkdirSync(join(d, 'src'), { recursive: true });
  writeFileSync(join(d, 'src/a.lua'), 'a');
  const pin = { repo: 'x/y', branch: 'dev', commit: COMMIT, testsImage: IMAGE, files: hashFiles(d, ['src/a.lua']) };
  writeFileSync(join(d, 'PIN.json'), JSON.stringify(pin));
  return { d, pin };
}

test('syncUpToDate: only a verified dir at the requested commit (and image) is up to date', () => {
  const { d, pin } = fakeVendor();
  try {
    assert.equal(syncUpToDate(d, pin, COMMIT), true);
    assert.equal(syncUpToDate(d, pin, COMMIT.slice(0, 9).toUpperCase()), true, 'prefix, any case');
    assert.equal(syncUpToDate(d, pin, COMMIT, IMAGE), true);
    assert.equal(syncUpToDate(d, pin, undefined), false, 'no commit means branch head: the network decides');
    assert.equal(syncUpToDate(d, pin, 'c'.repeat(40)), false, 'other commit');
    assert.equal(syncUpToDate(d, pin, COMMIT, IMAGE.replace('a'.repeat(64), 'd'.repeat(64))), false, 'other image');
    assert.equal(syncUpToDate(d, undefined, COMMIT), false);
    writeFileSync(join(d, 'src/a.lua'), 'edited');
    assert.equal(syncUpToDate(d, pin, COMMIT), false, 'hash mismatch');
    writeFileSync(join(d, 'src/a.lua'), 'a');
    writeFileSync(join(d, 'src/extra.lua'), 'x');
    assert.equal(syncUpToDate(d, pin, COMMIT), false, 'extra file');
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('sync.mjs is a no-op on a verified dir, and --force refetches (fails here: the remote does not exist)', () => {
  const { d } = fakeVendor();
  const script = fileURLToPath(new URL('./sync.mjs', import.meta.url));
  const run = (...args) =>
    spawnSync(process.execPath, [script, ...args], {
      encoding: 'utf8',
      timeout: 60_000,
      env: { ...process.env, POB2_VENDOR_DIR: d, POB2_REPO_URL: join(d, 'no-such-remote'), GIT_TERMINAL_PROMPT: '0' },
    });
  try {
    for (const args of [['--commit', COMMIT.slice(0, 12)], ['--pinned']]) {
      const r = run(...args);
      assert.equal(r.status, 0, r.stderr);
      assert.match(r.stdout, /pob2:sync up to date/);
    }
    // Forced, a different commit, or a changed file all go to the (nonexistent) remote, so they fail rather than skip.
    for (const args of [['--pinned', '--force'], ['--commit', 'c'.repeat(40)], []]) {
      const r = run(...args);
      assert.notEqual(r.status, 0, `${args.join(' ')} must not be a no-op`);
      assert.doesNotMatch(r.stdout, /up to date/);
    }
    writeFileSync(join(d, 'src/a.lua'), 'edited');
    assert.notEqual(run('--pinned').status, 0, 'a dir that fails verify is refetched');
    assert.equal(run('--pinned', '--commit', COMMIT).status, 2, '--pinned and --commit are exclusive');
    assert.equal(readFileSync(join(d, 'src/a.lua'), 'utf8'), 'edited', 'a failed fetch leaves vendor/pob2 alone');
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});
