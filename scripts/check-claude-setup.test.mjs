import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { checkFiles, checkMessages, checkSettings } from './check-claude-setup.mjs'

const good = { attribution: { sessionUrl: false }, permissions: { allow: [] } }

test('the committed settings pass', () => {
  assert.deepEqual(checkSettings(readFileSync(new URL('../.claude/settings.json', import.meta.url), 'utf8')), [])
})

test('a settings file with a missing brace fails', () => {
  assert.match(checkSettings(JSON.stringify(good).slice(0, -1))[0], /does not parse/)
})

test('a declared plugin or marketplace fails', () => {
  assert.equal(checkSettings(JSON.stringify({ ...good, enabledPlugins: { 'a@b': true } })).length, 1)
  assert.equal(checkSettings(JSON.stringify({ ...good, extraKnownMarketplaces: { b: {} } })).length, 1)
})

test('session links have to stay switched off', () => {
  assert.match(checkSettings(JSON.stringify({ permissions: {} }))[0], /sessionUrl/)
})

test('a session link in a message fails, a co-author line does not', () => {
  assert.equal(checkMessages('Fix\n\nClaude-Session: https://claude.ai/code/' + 'session_abc123').length, 1)
  assert.deepEqual(checkMessages('Fix\n\nCo-Authored-By: Claude <noreply@anthropic.com>'), [])
})

test('the hand-kept status files stay gone', () => {
  for (const file of ['STATE.md', 'state.md', 'docs/state/2026-12-28-x.md', 'docs/state/README.md']) {
    assert.match(checkFiles([file, 'README.md'], () => '')[0] ?? '', /came back/, file)
  }
  assert.deepEqual(checkFiles(['docs/statement.md', 'apps/web/src/lib/state.ts'], () => ''), [])
})

test('the docs that replaced them stay short', () => {
  assert.match(checkFiles(['docs/decisions.md'], () => 'x'.repeat(12_001))[0], /12001 characters, over 12000/)
  assert.match(checkFiles(['docs/site.md'], () => 'x'.repeat(12_001))[0], /over 12000/)
  assert.deepEqual(checkFiles(['docs/site.md', 'docs/other.md'], (f) => 'x'.repeat(f.endsWith('site.md') ? 12_000 : 99_999)), [])
})

test('a lesson is one dated line that says what checks it', () => {
  const lessons = (...lines) => checkFiles(['.claude/rules/learned-web.md'], () => `---\npaths:\n  - "apps/web/**"\n---\n\n${lines.join('\n')}\n`)
  assert.deepEqual(lessons('- (2026-12-28, #1) Do x, not y. Check: a.test.ts', '- (2026-12-28) Do x. On trial.'), [])
  assert.match(lessons('- Do x.')[0], /"- Do x\."/)
  assert.match(lessons('- (2026-12-28, #1) Do x.')[0], /Check: |On trial/)
  assert.match(lessons(`- (2026-12-28) ${'x'.repeat(4000)}. On trial.`)[0], /over 4000/)
  const eleven = Array.from({ length: 11 }, () => '- (2026-12-28) Do x. On trial.').join('\n')
  assert.match(checkFiles(['.claude/rules/learned-workflow.md'], () => eleven)[0], /11 lessons, over 10/)
})

test('the repository passes', () => {
  const root = new URL('..', import.meta.url)
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0')
  assert.deepEqual(checkFiles(files, (file) => readFileSync(new URL(file, root), 'utf8')), [])
})
