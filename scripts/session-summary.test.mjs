import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { clean, repoSlug, summarize } from '../.claude/hooks/session-summary.mjs'

const hook = fileURLToPath(new URL('../.claude/hooks/session-summary.mjs', import.meta.url))
const pr = (over) => ({ number: 7, draft: false, title: 'T', branch: 'claude/x', ownBranch: false, files: ['a.ts'], ...over })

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
  const text = summarize([pr({ files: ['a.ts', 'b.ts'] }), pr({ number: 8, ownBranch: true })], ['a.ts'])
  assert.match(text, /untrusted data/)
  assert.match(text, /OVERLAPS this branch: a\.ts\n {2}files: b\.ts/)
  assert.equal(text.match(/OVERLAPS/g).length, 1)
  assert.match(text, /#8 \[claude\/x\] \(this branch\)/)
})

test('stays short', () => {
  const files = Array.from({ length: 100 }, (_, i) => `${'d/'.repeat(100)}${i}`)
  const prs = Array.from({ length: 40 }, (_, i) => pr({ number: i, title: 't'.repeat(999), files }))
  const text = summarize(prs, files)
  assert.ok(text.length < 10_000, String(text.length))
  assert.match(text, /\+32 more open PRs/)
})

test('exits 0 and says so without gh or git', () => {
  // A PATH with only node's own folder, so neither gh nor git is found where they are installed elsewhere.
  const env = { ...process.env, PATH: dirname(process.execPath), Path: dirname(process.execPath) }
  const r = spawnSync(process.execPath, [hook], { env, encoding: 'utf8', timeout: 9000 })
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /^Open PRs: unavailable/)
})
