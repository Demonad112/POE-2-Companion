// Stop hook: Claude can't finish a turn while changed code fails typecheck or lint. Registered in .claude/settings.json.
//
// "Changed" means different from origin/main, committed or not. A state that passed is remembered, so later turns that
// leave the code alone cost nothing. Exit 2 sends stderr back to Claude; every other path lets the turn end.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const CODE = /^(?:(?:apps|packages)\/.+\.(?:[cm]?[jt]sx?|json)|package(?:-lock)?\.json|tsconfig\.base\.json)$/;

const git = (...args) => {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
  return r.status === 0 ? r.stdout.trim() : null;
};
const lines = (text) => (text ? text.split('\n') : []);
const letGo = (message) => {
  if (message) console.log(JSON.stringify({ systemMessage: `quick-check: ${message}` }));
  process.exit(0);
};

/** Runs an npm command line; the output is only kept for a failure. */
const run = (command) =>
  new Promise((done) => {
    const child = spawn(command, { cwd: root, shell: true, env: { ...process.env, FORCE_COLOR: '0' } });
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (out += d));
    child.on('error', (e) => done({ command, ok: false, out: String(e) }));
    child.on('close', (code) => done({ command, ok: code === 0, out }));
  });

const newest = (dir) =>
  Math.max(0, ...readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => statSync(join(f.parentPath, f.name)).mtimeMs));

let input = {};
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  // Run by hand without input: check as usual.
}

const base = git('merge-base', 'origin/main', 'HEAD') ?? 'HEAD';
const changed = [...new Set([
  ...lines(git('diff', '--name-only', base)),
  ...lines(git('ls-files', '--others', '--exclude-standard')),
])].filter((f) => CODE.test(f)).sort();
if (changed.length === 0) letGo();

const hash = createHash('sha256').update(base);
for (const f of changed) {
  hash.update(`\0${f}\0`);
  if (existsSync(join(root, f))) hash.update(readFileSync(join(root, f)));
}
const fingerprint = hash.digest('hex');

const stateFile = resolve(root, git('rev-parse', '--git-path', 'claude-quick-check') ?? '.git/claude-quick-check');
const state = existsSync(stateFile) ? readFileSync(stateFile, 'utf8') : '';
if (state === `pass ${fingerprint}`) letGo();
// Already sent back for exactly this code: Claude can't or won't fix it, so don't loop.
if (input.stop_hook_active && state === `fail ${fingerprint}`) letGo('typecheck or lint still fails, and nothing changed since the last try.');
if (!existsSync(join(root, 'node_modules'))) letGo('skipped, node_modules is missing. Run npm ci.');

// apps/web resolves @poe2/core to dist/. Rebuild only a stale one: tests running in the background read it too.
const built = join(root, 'packages/core/dist/index.js');
const stale = !existsSync(built) || newest(join(root, 'packages/core/src')) > statSync(built).mtimeMs;
let results = stale ? [await run('npm run build -w @poe2/core')] : [];
if (results.every((r) => r.ok)) {
  results = await Promise.all([run('npm run typecheck --workspaces --if-present'), run('npm run lint')]);
}

const failed = results.filter((r) => !r.ok);
writeFileSync(stateFile, `${failed.length ? 'fail' : 'pass'} ${fingerprint}`);
if (failed.length === 0) letGo();
console.error(
  ['quick-check: changed code must pass typecheck and lint before you finish. Fix this, or tell the user why it stays.',
    ...failed.map((r) => `\n$ ${r.command}\n${r.out.trim().slice(-4000)}`)].join('\n'),
);
process.exit(2);
