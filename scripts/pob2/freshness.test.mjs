// node --test: the stale-data guard's verdicts, from fixtures only (no network, no repo pins), so a PoB bump in flight
// never breaks PR CI. The live check runs on a schedule in .github/workflows/freshness.yml.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkedGame, evaluate, newestPatch, patchKey, summaryTitle } from './freshness.mjs';
import { ROOT } from './run.mjs';

const pin = { manifestVersion: '0.26.0', commit: 'a'.repeat(40) };
const version = { pobVersion: '0.26.0', pobCommit: 'a'.repeat(40) };
const lock = { tag: 'pob-calc-v0.26.0-1', pinCommit: 'a'.repeat(40) };
const checked = { patch: '1.0.0c', hotfix: 5 };
const base = { pin, version, lock, checked, latestPob: 'v0.26.0', latestGame: { patch: '1.0.0c', hotfix: 5 } };

test('all current: no errors or warnings', () => {
  const r = evaluate(base);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
  assert.equal(r.notes.length, 2);
});

test('a newer PoB release fails and names both versions', () => {
  const r = evaluate({ ...base, latestPob: 'v0.27.0' });
  assert.equal(r.errors.length, 1);
  assert.match(r.errors[0], /pins 0\.26\.0.*v0\.27\.0/);
});

test('data or engine out of step with PIN.json fails', () => {
  assert.match(evaluate({ ...base, version: { ...version, pobVersion: '0.25.0' } }).errors[0], /data:build/);
  assert.match(evaluate({ ...base, lock: { ...lock, pinCommit: 'b'.repeat(40) } }).errors[0], /Browser engine/);
});

test('a newer letter patch or line fails; a newer hotfix only warns', () => {
  assert.match(evaluate({ ...base, latestGame: { patch: '1.0.0d', hotfix: 0 } }).errors[0], /patch ahead.*1\.0\.0d/);
  assert.equal(evaluate({ ...base, latestGame: { patch: '1.1.0', hotfix: 0 } }).errors.length, 1);
  const hot = evaluate({ ...base, latestGame: { patch: '1.0.0c', hotfix: 7 } });
  assert.deepEqual(hot.errors, []);
  assert.match(hot.warnings[0], /hotfix 7/);
});

test('an unreadable source warns, never passes as current or fails', () => {
  const r = evaluate({ ...base, latestPob: null, latestGame: null });
  assert.deepEqual(r.errors, []);
  assert.equal(r.warnings.length, 2);
});

test('newestPatch reads forum titles', () => {
  const html = '<a>1.0.0b Patch Notes</a><a>1.0.0c Hotfix 7</a><a>1.0.0c Patch Notes</a><a>1.0.0c Hotfix #3</a><a>0.5.5 Patch Notes</a>';
  assert.deepEqual(newestPatch(html), { patch: '1.0.0c', hotfix: 7 });
  assert.deepEqual(newestPatch('<a>1.0.0d Hotfix</a><a>1.0.0c Hotfix 9</a>'), { patch: '1.0.0d', hotfix: 1 });
  assert.equal(newestPatch('<html>Just a moment...</html>'), null);
  assert.ok(patchKey('1.0.0c') && !patchKey('soon'));
});

test('checkedGame reads the real CHECKED_GAME', () => {
  const c = checkedGame(readFileSync(join(ROOT, 'apps/web/src/data/checkedGame.ts'), 'utf8'));
  assert.ok(patchKey(c.patch, c.hotfix), `unparseable CHECKED_GAME: ${JSON.stringify(c)}`);
});

test('a source older than CHECKED_GAME says it cannot see 1.0, never that it matches', () => {
  for (const latestGame of [newestPatch('<a>0.5.5h Patch Notes</a>'), { patch: '1.0.0c', hotfix: 4 }]) {
    const r = evaluate({ ...base, latestGame });
    assert.deepEqual(r.errors, []);
    assert.equal(r.warnings.length, 1);
    assert.match(r.warnings[0], /can't see 1\.0 patches, check by hand/);
    assert.ok(r.warnings[0].includes(latestGame.patch));
    assert.ok(!r.notes.some((n) => /matches/.test(n)));
    assert.equal(summaryTitle(r), '## Could not confirm the site data is current');
  }
  assert.equal(summaryTitle(evaluate(base)), '## Site data is current');
  assert.equal(summaryTitle(evaluate({ ...base, latestPob: 'v0.27.0' })), '## Site data is behind');
});
