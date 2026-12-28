// Stop hook: Claude can't end a turn while the branch's open PR has an incomplete Handoff, or one older than its last push.
// Registered in .claude/settings.json. It sends Claude back once per pushed commit, and costs nothing once that is done.
// Exit 2 sends stderr back to Claude; every other path lets the turn end. Project threads run no hooks: there the handoff
// skill runs the same check.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { branchHandoff, run } from '../../scripts/handoff.mjs';

const root = resolve(import.meta.dirname, '../..');
const letGo = (message) => {
  if (message) console.log(JSON.stringify({ systemMessage: `handoff-check: ${message}` }));
  process.exit(0);
};

const branch = run('git', 'branch', '--show-current').out;
const pushed = branch && run('git', 'rev-parse', '--verify', '--quiet', `refs/remotes/origin/${branch}`).out;
if (!pushed) letGo();

const stateFile = resolve(root, run('git', 'rev-parse', '--git-path', 'claude-handoff-check').out ?? '.git/claude-handoff-check');
if (existsSync(stateFile) && readFileSync(stateFile, 'utf8') === pushed) letGo();

const { error, pr, slug, problems } = branchHandoff();
if (error) letGo(error);
if (!pr) letGo();
// Remembered either way: once per push is enough. This is the commit compared above, not GitHub's head, which can differ.
writeFileSync(stateFile, pushed);
if (problems.length === 0) letGo();
console.error(
  [`handoff-check: bring the Handoff of #${Number(pr.number)} up to date before you finish.`,
    ...problems.map((p) => `- ${p}`),
    `Set "Updated for: ${pr.head.sha.slice(0, 7)}", then: gh api -X PATCH repos/${slug}/pulls/${Number(pr.number)} -F body=@<file>`,
    'If something was corrected, rejected or fixed twice since the last push, add the lesson too (.claude/skills/handoff/SKILL.md).'].join('\n'),
);
process.exit(2);
