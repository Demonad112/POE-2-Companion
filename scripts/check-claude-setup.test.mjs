import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { checkMessages, checkSettings } from './check-claude-setup.mjs'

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
