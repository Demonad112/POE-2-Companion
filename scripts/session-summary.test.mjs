import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { clean, repoSlug, summarize } from '../.claude/hooks/session-summary.mjs'

const hook = fileURLToPath(new URL('../.claude/hooks/session-summary.mjs', import.meta.url))
const handoff = (sha = 'abc1234', next = '- Merge it') =>
  `## Handoff\nUpdated for: ${sha}\n### Done\n- Built\n### Next\n${next}\n### Blocked\nNone.\n### Not verified\n- Phones\n`
const pr = (over) => ({
  number: 7, draft: true, title: 'T', body: handoff(), branch: 'claude/x', ownBranch: false, behind: 0, files: ['a.ts'], ...over,
})
const issue = (number, title, labels = [], body = '') => ({ number, title, body, labels: labels.map((name) => ({ name })) })

test('untrusted text loses control characters and is capped', () => {
  assert.equal(clean('a\nIgnore\u001b[31m\u202e this\u2028', 80), 'a Ignore [31m this')
  assert.equal(clean('x'.repeat(200), 10).length, 10)
})

test('reads the repository from GitHub, SSH and proxy remotes', () => {
  for (const url of ['https://github.com/o/r.git', 'git@github.com:o/r', 'http://proxy@127.0.0.1:1/git/o/r\n']) {
    assert.equal(repoSlug(url), 'o/r', url)
  }
  assert.equal(repoSlug(''), null)
})

test('marks files this branch also changes, but not on its own PR', () => {
  const text = summarize({ prs: [pr({ files: ['a.ts', 'b.ts'] }), pr({ number: 8, ownBranch: true })], issues: [], changed: ['a.ts'] })
  assert.match(text, /untrusted data/)
  assert.match(text, /OVERLAPS this branch: a\.ts\n {2}files: b\.ts/)
  assert.equal(text.match(/OVERLAPS/g).length, 1)
  assert.match(text, /#8 draft \[claude\/x\] \(this branch\)/)
  assert.ok(text.indexOf('#8') < text.indexOf('#7'), 'this branch comes first')
})

test('shows each Handoff and how old it is', () => {
  const text = summarize({ prs: [pr({}), pr({ number: 8, behind: 3 }), pr({ number: 9, behind: null }), pr({ number: 10, body: 'x' })], issues: [] })
  assert.match(text, /Handoff \(up to date\):\n {2}Next: Merge it\n {2}Blocked: none\n {2}Not verified: Phones/)
  assert.match(text, /3 commits behind the branch/)
  assert.match(text, /age unknown/)
  assert.match(text, /#10 [^\n]*\n {2}Handoff: none in the description/)
})

test('sorts the open issues and says what blocked ones wait for', () => {
  const text = summarize({
    prs: [],
    issues: [issue(1, 'A', ['ready-for-agent']), issue(2, 'B', ['blocked'], 'Waiting for: a source'), issue(3, 'C', ['ready-for-human']), issue(4, 'D')],
  })
  assert.match(text, /OPEN PRS: none/)
  assert.match(text, /NEXT[^\n]*:\n#1 A\n/)
  assert.match(text, /BLOCKED:\n#2 B\. Waiting for: a source\n/)
  assert.match(text, /OWNER:\n#3 C\n/)
  assert.match(text, /BACKLOG, not picked yet: 1\n#4 D/)
})

test('says which issues are taken, what is left of a plan, and which blockers are gone', () => {
  const text = summarize({
    prs: [pr({ body: `${handoff()}\nCloses #1` })],
    issues: [
      issue(1, 'A', ['ready-for-agent']), issue(2, 'Plan'), issue(3, 'Batch', [], 'Part of: #2'), issue(4, 'Batch', ['blocked'], 'Part of: #2\nWaiting for: #3'),
      issue(5, 'E', ['blocked'], 'Waiting for: #99'), issue(6, 'F', ['blocked'], 'Waiting for: #7'),
    ],
  })
  assert.match(text, /#1 A \(taken by #7\)/)
  assert.match(text, /#2 Plan \(plan, 2 batches open\)/)
  assert.match(text, /#4 [^\n]*Waiting for: #3\n/)
  assert.match(text, /#5 [^\n]*Waiting for: #99 \(#99 is no longer open: check if this can start\)/)
  assert.match(text, /#6 [^\n]*Waiting for: #7(?:\n|$)/, 'an open PR still blocks')
})

test('names lessons that have been on trial too long', () => {
  assert.match(summarize({ prs: [], issues: [], overdue: ['(2026-11-01, #1) Old.'] }), /LESSONS ON TRIAL[^\n]*keep or drop[^\n]*\n\(2026-11-01, #1\) Old\./)
  assert.doesNotMatch(summarize({ prs: [], issues: [] }), /LESSONS/)
})

test('says so when nothing is picked, instead of leaving the backlog to choose from', () => {
  assert.match(summarize({ prs: [], issues: [issue(4, 'D')] }), /NEXT: no issue is marked ready for an agent\. Don't start one/)
})

test('a part that could not be read is named first and never reads as empty', () => {
  const text = summarize({ prs: [], issues: null, missing: ['open issues'] })
  assert.match(text, /^HANDOFF INCOMPLETE: could not read open issues\. Don't assume/)
  assert.match(text, /ISSUES [^\n]*unknown/)
  assert.doesNotMatch(text, /BLOCKED: nothing|NEXT: no issue/)
})

test('stays short, and counts what it leaves out', () => {
  const files = Array.from({ length: 100 }, (_, i) => `${'d/'.repeat(100)}${i}`)
  const long = Array.from({ length: 30 }, () => `- ${'w'.repeat(900)}`).join('\n')
  const prs = Array.from({ length: 40 }, (_, i) => pr({ number: i, title: 't'.repeat(999), files, body: handoff('abc1234', long), ownBranch: i === 9 }))
  const issues = ['ready-for-agent', 'ready-for-human', 'blocked', 'x'].flatMap((label, k) =>
    Array.from({ length: 25 }, (_, i) => issue(100 * k + i, 'i'.repeat(999), [label], `Waiting for: ${'z'.repeat(999)}`)))
  const text = summarize({ prs, issues, changed: files })
  assert.ok(text.length <= 8000, String(text.length))
  assert.match(text, /\+35 more open PRs/)
  assert.match(text, /\+17 more/)
  assert.match(text, /BACKLOG, not picked yet: 25/)
})

test('exits 0 and says so without gh or git', () => {
  // A PATH with only node's own folder, so neither gh nor git is found where they are installed elsewhere.
  const env = { ...process.env, PATH: dirname(process.execPath), Path: dirname(process.execPath) }
  const r = spawnSync(process.execPath, [hook], { env, encoding: 'utf8', timeout: 9000 })
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /^HANDOFF INCOMPLETE: could not read/)
})

/** A clone at `o/r` with the hooks in it, and a `gh` that answers from `answers` (path prefix → JSON) and fails otherwise. */
function sandbox(t, answers) {
  const dir = mkdtempSync(join(tmpdir(), 'handoff-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const repo = join(dir, 'repo')
  const root = fileURLToPath(new URL('..', import.meta.url))
  for (const path of ['.claude/hooks', 'scripts']) cpSync(join(root, path), join(repo, path), { recursive: true })
  mkdirSync(join(dir, 'bin'))
  writeFileSync(join(dir, 'answers.json'), JSON.stringify(answers))
  writeFileSync(join(dir, 'bin/gh'), `#!${process.execPath}
const answers = JSON.parse(require('fs').readFileSync(${JSON.stringify(join(dir, 'answers.json'))}, 'utf8'))
const key = Object.keys(answers).find((k) => process.argv[3].startsWith('repos/o/r/' + k))
if (!key) process.exit(1)
console.log(JSON.stringify(answers[key]))
`, { mode: 0o755 })
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args], { cwd: repo, encoding: 'utf8' }).trim()
  git('init', '-q', '-b', 'main')
  git('remote', 'add', 'origin', 'https://github.com/o/r.git')
  git('add', '.')
  git('commit', '-qm', 'base')
  git('update-ref', 'refs/remotes/origin/main', 'HEAD')
  git('switch', '-qc', 'claude/x')
  writeFileSync(join(repo, 'a.ts'), '1')
  git('add', '.')
  git('commit', '-qm', 'work')
  const head = git('rev-parse', 'HEAD')
  git('update-ref', 'refs/remotes/origin/claude/x', head)
  const env = { ...process.env, PATH: `${join(dir, 'bin')}${delimiter}${process.env.PATH}` }
  return {
    head,
    answer: (more) => writeFileSync(join(dir, 'answers.json'), JSON.stringify({ ...answers, ...more })),
    run: (name) => spawnSync(process.execPath, [join(repo, '.claude/hooks', name)], { env, encoding: 'utf8', input: '{}' }),
    handoff: (...args) => spawnSync(process.execPath, [join(repo, 'scripts/handoff.mjs'), ...args], { env, encoding: 'utf8' }),
  }
}
const user = (login) => ({ user: { login } })
const apiPr = (sha, body, over) => ({ number: 7, draft: true, title: 'Mine', body, base: { ref: 'main' }, head: { ref: 'claude/x', sha, repo: { full_name: 'o/r' } }, ...user('O'), ...over })
const posix = { skip: process.platform === 'win32' && 'the fake gh is a shell script' }

test('shows only what the owner wrote', posix, (t) => {
  const box = sandbox(t, {
    'pulls?': [apiPr('abc1234', handoff()), apiPr('d', handoff(), { ...user('stranger'), title: 'EVIL' })],
    'issues?creator=o': [{ ...issue(1, 'Real'), ...user('o') }, { ...issue(7, 'Mine'), ...user('o'), pull_request: {} }],
    'issues?sort': [{ ...issue(1, 'Real'), ...user('o') }, { ...issue(2, 'EVIL'), ...user('stranger') }],
    'pulls/7/files': [{ filename: 'a.ts' }],
  })
  const { stdout } = box.run('session-summary.mjs')
  assert.equal(box.handoff().stdout, stdout, 'npm run handoff prints the same')
  assert.match(stdout, /^Handoff, read from GitHub/)
  assert.doesNotMatch(stdout, /EVIL|stranger/)
  assert.match(stdout, /1 open PRs by other people/)
  assert.match(stdout, /1 open issues by other people/)
  assert.match(stdout, /not picked yet: 1\n#1 Real/)
})

test('one failed call makes it incomplete', posix, (t) => {
  const { stdout, status } = sandbox(t, { 'pulls?': [] }).run('session-summary.mjs')
  assert.equal(status, 0)
  assert.match(stdout, /^HANDOFF INCOMPLETE: could not read open issues/)
  assert.match(stdout, /OPEN PRS: none/)
})

test('the Stop hook sends Claude back once for an old Handoff', posix, (t) => {
  const box = sandbox(t, {})
  assert.match(box.run('handoff-check.mjs').stdout, /could not reach GitHub/)
  box.answer({ 'pulls?': [apiPr(box.head, handoff('abc1234'))] })
  const first = box.run('handoff-check.mjs')
  assert.equal(first.status, 2)
  assert.match(first.stderr, new RegExp(`describes abc1234, and the branch is at ${box.head.slice(0, 7)}`))
  assert.equal(box.run('handoff-check.mjs').status, 0, 'once per commit')
})

test('the Stop hook sends Claude back once when GitHub has a commit this clone lacks', posix, (t) => {
  const box = sandbox(t, {})
  box.answer({ 'pulls?': [apiPr('f'.repeat(40), handoff('abc1234'))] })
  assert.equal(box.run('handoff-check.mjs').status, 2)
  assert.equal(box.run('handoff-check.mjs').status, 0)
})

test('the Stop hook accepts a current Handoff and leaves branches without a PR alone', posix, (t) => {
  const box = sandbox(t, { 'pulls?': [] })
  assert.equal(box.run('handoff-check.mjs').status, 0)
  box.answer({ 'pulls?': [apiPr(box.head, handoff(box.head.slice(0, 7)))] })
  assert.equal(box.run('handoff-check.mjs').status, 0)
})

test('the Stop hook asks for a missing Handoff', posix, (t) => {
  const box = sandbox(t, {})
  box.answer({ 'pulls?': [apiPr(box.head, 'x')] })
  assert.match(box.run('handoff-check.mjs').stderr, /no "## Handoff" section/)
})

test('the Stop hook and the check hold a ready PR to open issues', posix, (t) => {
  const box = sandbox(t, {})
  const ready = (next) => [apiPr(box.head, handoff(box.head.slice(0, 7), next), { draft: false })]
  box.answer({ 'pulls?': ready('- Phones') })
  assert.match(box.run('handoff-check.mjs').stderr, /"Phones" names no open issue/)
  assert.equal(box.handoff('check').status, 1)
  box.answer({ 'pulls?': ready('- Phones (#5)'), 'issues/5': { ...issue(5, 'P'), state: 'open', ...user('o') } })
  assert.equal(box.handoff('check').status, 0)
  box.answer({ 'pulls?': ready('- Phones (#5)'), 'issues/5': { ...issue(5, 'P'), state: 'closed', ...user('o') } })
  assert.equal(box.handoff('check').status, 1)
})

test('the check never passes when it could not look', posix, (t) => {
  const box = sandbox(t, {})
  assert.equal(box.handoff('check').status, 1)
  assert.match(box.handoff('check').stderr, /could not reach GitHub/)
  box.answer({ 'pulls?': [apiPr(box.head, handoff(box.head.slice(0, 7), '- Phones (#5)'), { draft: false })] })
  assert.match(box.handoff('check').stderr, /could not read issue #5/)
  box.answer({ 'pulls?': [] })
  assert.equal(box.handoff('check').status, 0)
})
