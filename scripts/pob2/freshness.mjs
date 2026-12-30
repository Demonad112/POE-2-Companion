#!/usr/bin/env node
// Stale-data guard (run by .github/workflows/freshness.yml on a schedule; never on PRs).
// Fails with a plain message when the site is behind:
//   - PoB: the newer of the latest PathOfBuilding-PoE2 release and the version in master's manifest.xml (upstream
//     doesn't always tag a release: 0.28.1) vs vendor/pob2/PIN.json, generated/version.json and the browser engine
//     lock (apps/web/pob-calc.lock.json). These three also have to agree with each other.
//   - Game: the newest patch and hotfix on PoE2DB vs CHECKED_GAME in apps/web/src/data/checkedGame.ts. PoE2DB's home
//     page links a Version_<patch> page per patch, and that page carries the notes and every hotfix. GGG's own pages
//     need a browser, and its old Early Access forum stopped at 0.5.5h.
//     A newer letter patch or league line fails; a newer hotfix only warns. If a page can't be read (blocked,
//     challenge page, layout change) the game half warns instead of failing, so a bad fetch never reads as "current".
//     The same goes for a source whose newest patch is older than CHECKED_GAME: it can't see the patches that matter.
// No issues, no PRs: a failed scheduled run is the notification.
// Usage: node scripts/pob2/freshness.mjs   (env: GITHUB_TOKEN, POB_RELEASE_REPO, PATCH_INDEX_URL)
import { appendFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { manifestVersion } from './lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const POB_RELEASE_REPO = process.env.POB_RELEASE_REPO ?? 'PathOfBuildingCommunity/PathOfBuilding-PoE2';
export const PATCH_INDEX_URL = process.env.PATCH_INDEX_URL ?? 'https://poe2db.tw/';

/** "v0.27.0" / "pob-calc-v0.27.0-1" / "0.27.0" → [0, 27, 0]; null if none. */
export function semver(text) {
  const m = /(\d+)\.(\d+)\.(\d+)/.exec(String(text ?? ''));
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

export function compareSemver(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

/** "1.0.0c" (+ hotfix) → [1, 0, 0, letter, hotfix], comparable left to right. Same order as apps/web/src/lib/patch.ts. */
export function patchKey(patch, hotfix = 0) {
  const m = /^(\d+)\.(\d+)\.(\d+)([a-z])?$/i.exec(String(patch).trim());
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] ? m[4].toLowerCase().charCodeAt(0) - 96 : 0, hotfix];
}

const compareKeys = (a, b) => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
};

/** Every "X.Y.Z[l] Patch Notes" / "X.Y.Z[l] Hotfix [#]N" in a page → the newest { patch, hotfix }, or null. */
export function newestPatch(html) {
  const re = /\b(\d+\.\d+\.\d+[a-z]?)\s+(?:(Patch\s+Notes)|Hotfix(?:\s*#?\s*(\d+))?)/gi;
  let best = null;
  for (const m of String(html).matchAll(re)) {
    const found = { patch: m[1].toLowerCase(), hotfix: m[2] ? 0 : Number(m[3] ?? 1) };
    const key = patchKey(found.patch, found.hotfix);
    if (key && (!best || compareKeys(key, patchKey(best.patch, best.hotfix)) > 0)) best = found;
  }
  return best;
}

/** PoE2DB's home page → the newest Version_<patch> link as { patch, url }, or null. Links write the letter in capitals. */
export function newestVersionLink(html, base) {
  let best = null;
  for (const m of String(html).matchAll(/href=["']([^"']*\/Version_(\d+\.\d+\.\d+[a-z]?))["']/gi)) {
    const patch = m[2].toLowerCase();
    const key = patchKey(patch);
    if (key && (!best || compareKeys(key, patchKey(best.patch)) > 0)) best = { patch, url: new URL(m[1], base).href };
  }
  return best;
}

/**
 * A PoE2DB Version_<patch> page → that patch with its newest hotfix. Takes "1.0.1 Hotfix 5" and a bare "Hotfix 5"
 * heading; a hotfix named for another patch never counts, and a newer patch named on the page wins.
 */
export function newestOnVersionPage(html, patch) {
  let best = { patch: patch.toLowerCase(), hotfix: 0 };
  const consider = (found) => {
    const key = patchKey(found.patch, found.hotfix);
    if (key && compareKeys(key, patchKey(best.patch, best.hotfix)) > 0) best = found;
  };
  const named = newestPatch(html);
  if (named) consider(named);
  for (const m of String(html).matchAll(/(?<!\d+\.\d+\.\d+[a-z]?\s*)\bHotfix\s*#?\s*(\d+)/gi))
    consider({ patch: patch.toLowerCase(), hotfix: Number(m[1]) });
  return best;
}

/** CHECKED_GAME's patch and hotfix, read from the TS source without compiling it. */
export function checkedGame(source) {
  const block = /CHECKED_GAME\s*=\s*\{([\s\S]*?)\}/.exec(source)?.[1] ?? '';
  const patch = /patch:\s*["']([^"']+)["']/.exec(block)?.[1];
  const hotfix = Number(/hotfix:\s*(\d+)/.exec(block)?.[1] ?? 0);
  if (!patch) throw new Error('could not read CHECKED_GAME.patch from apps/web/src/data/checkedGame.ts');
  return { patch, hotfix };
}

const label = (p) => (p.hotfix ? `${p.patch} hotfix ${p.hotfix}` : p.patch);

/**
 * Pure verdict. `latestPob` is a release tag, `masterPob` the version in upstream master's manifest.xml and
 * `latestGame` is { patch, hotfix }; each is null when it couldn't be read.
 * Returns { errors, warnings, notes } as plain sentences.
 */
export function evaluate({ pin, version, lock, checked, latestPob, masterPob, latestGame }) {
  const errors = [];
  const warnings = [];
  const notes = [];
  const pinV = semver(pin.manifestVersion);
  const lockV = semver(lock.tag);

  if (version.pobVersion !== pin.manifestVersion || version.pobCommit !== pin.commit)
    errors.push(`Data is out of step with the PoB pin: version.json has PoB ${version.pobVersion} (${String(version.pobCommit).slice(0, 7)}), PIN.json has ${pin.manifestVersion} (${pin.commit.slice(0, 7)}). Run npm run data:build.`);
  if (lock.pinCommit !== pin.commit || !lockV || !pinV || compareSemver(lockV, pinV) !== 0)
    errors.push(`Browser engine is out of step with the data: pob-calc.lock.json is ${lock.tag} (${String(lock.pinCommit).slice(0, 7)}), PIN.json is ${pin.manifestVersion} (${pin.commit.slice(0, 7)}). The in-browser calculator stays off until they match (runbook §1).`);

  const sources = [
    { name: `the latest ${POB_RELEASE_REPO} release`, text: latestPob, said: `${POB_RELEASE_REPO} has released ${latestPob}` },
    { name: `the version on ${POB_RELEASE_REPO}'s master`, text: masterPob, said: `${POB_RELEASE_REPO}'s master is at ${masterPob}` },
  ];
  const read = [];
  const unread = [];
  for (const source of sources) {
    const v = semver(source.text);
    if (v) read.push({ ...source, v });
    else unread.push(source.text == null ? source.name : `${source.name} ("${source.text}" has no version number)`);
  }
  if (unread.length) warnings.push(`Could not read ${unread.join(' or ')}, so the PoB version was not fully checked.`);
  const newest = read.sort((a, b) => compareSemver(b.v, a.v))[0];
  if (newest && pinV && compareSemver(newest.v, pinV) > 0)
    errors.push(`PoB is a release behind: the site pins ${pin.manifestVersion}, and ${newest.said}. Re-pin data, engine and oracles together (runbook §1).`);
  else if (read.length === sources.length)
    notes.push(`PoB ${pin.manifestVersion} is current (release ${latestPob}, master ${masterPob}).`);

  if (latestGame == null) warnings.push(`Could not read PoE2DB's patch pages (${PATCH_INDEX_URL}), so the game patch was not checked. Last hand check: ${label(checked)}.`);
  else {
    const have = patchKey(checked.patch, checked.hotfix);
    const live = patchKey(latestGame.patch, latestGame.hotfix);
    if (!have) errors.push(`CHECKED_GAME.patch "${checked.patch}" is not a patch like 1.0.0c.`);
    else if (compareKeys(live.slice(0, 4), have.slice(0, 4)) > 0)
      errors.push(`The game is a patch ahead of the site: PoE2DB lists ${label(latestGame)}, and the site was last checked against ${label(checked)}. Review the patch notes, update the content, then CHECKED_GAME in apps/web/src/data/checkedGame.ts.`);
    else if (compareKeys(live, have) < 0)
      warnings.push(`PoE2DB's newest patch is ${label(latestGame)}, older than the checked ${label(checked)}, so this check can't see the newest patches, check by hand on GGG's site.`);
    else if (live[4] > have[4])
      warnings.push(`A newer hotfix is out: ${label(latestGame)} (site checked against ${label(checked)}). Read it and bump CHECKED_GAME.hotfix if nothing needs changing.`);
    else notes.push(`Game patch ${label(checked)} matches the newest patch notes (${label(latestGame)}).`);
  }
  return { errors, warnings, notes };
}

/** The run summary's heading. A warning means something was not checked, so it must not read as current. */
export function summaryTitle({ errors, warnings }) {
  if (errors.length) return '## Site data is behind';
  return warnings.length ? '## Could not confirm the site data is current' : '## Site data is current';
}

async function latestPobRelease() {
  const headers = { accept: 'application/vnd.github+json', 'user-agent': 'poe2-companion-freshness' };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  try {
    const res = await fetch(`https://api.github.com/repos/${POB_RELEASE_REPO}/releases/latest`, { headers });
    if (!res.ok) return null;
    return (await res.json()).tag_name ?? null;
  } catch {
    return null;
  }
}

async function masterPobVersion() {
  try {
    const res = await fetch(`https://raw.githubusercontent.com/${POB_RELEASE_REPO}/master/manifest.xml`);
    return res.ok ? manifestVersion(await res.text()) : null;
  } catch {
    return null;
  }
}

async function latestGamePatch() {
  const get = async (url) => {
    const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (poe2-companion freshness check)' } });
    return res.ok ? res.text() : null;
  };
  try {
    const home = await get(PATCH_INDEX_URL);
    const link = home && newestVersionLink(home, PATCH_INDEX_URL);
    if (!link) return null;
    const page = await get(link.url);
    return page ? newestOnVersionPage(page, link.patch) : null;
  } catch {
    return null;
  }
}

async function main() {
  const json = (rel) => JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));
  const result = evaluate({
    pin: json('vendor/pob2/PIN.json'),
    version: json('packages/data/generated/version.json'),
    lock: json('apps/web/pob-calc.lock.json'),
    checked: checkedGame(readFileSync(join(ROOT, 'apps/web/src/data/checkedGame.ts'), 'utf8')),
    latestPob: await latestPobRelease(),
    masterPob: await masterPobVersion(),
    latestGame: await latestGamePatch(),
  });
  for (const n of result.notes) console.log(`ok: ${n}`);
  for (const w of result.warnings) console.log(`::warning title=Freshness::${w}`);
  for (const e of result.errors) console.log(`::error title=Site data is behind::${e}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const lines = [
      summaryTitle(result),
      ...result.errors.map((e) => `- ❌ ${e}`),
      ...result.warnings.map((w) => `- ⚠️ ${w}`),
      ...result.notes.map((n) => `- ✅ ${n}`),
    ];
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n`);
  }
  process.exitCode = result.errors.length ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
