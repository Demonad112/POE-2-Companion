import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { gateProblems, needsCode, RUNS_WHEN } from './ci-gate.mjs'

const script = fileURLToPath(new URL('./ci-gate.mjs', import.meta.url))
const CONDITIONAL = Object.keys(RUNS_WHEN).filter((job) => job !== 'changes')

/** The needs context of a run: every job succeeded and every filter said true, unless overridden. */
const run = ({ outputs = {}, results = {} } = {}) => ({
  ...Object.fromEntries(Object.keys(RUNS_WHEN).map((job) => [job, { result: results[job] ?? 'success', outputs: {} }])),
  changes: { result: results.changes ?? 'success', outputs: { code: 'true', pob2: 'true', pobcalc: 'true', ...outputs } },
})
const allSkipped = Object.fromEntries(CONDITIONAL.map((job) => [job, 'skipped']))
const docsOnly = { code: 'false', pob2: 'false', pobcalc: 'false' }

test('docs-only is *.md, docs/** and LICENSE', () => {
  assert.equal(needsCode(['README.md', 'apps/web/TASTE.md', 'docs/design/v2/page.html', 'LICENSE']), false)
  for (const file of ['apps/web/src/a.ts', 'apps/docs/a.ts', 'packages/x/LICENSE', 'README.mdx', '.github/workflows/ci.yml']) {
    assert.equal(needsCode(['README.md', file]), true, file)
  }
})

test('an empty diff runs everything', () => {
  assert.equal(needsCode([]), true)
})

test('the code mode reads NUL-separated paths', () => {
  const code = (input) => spawnSync(process.execPath, [script, 'code'], { input, encoding: 'utf8' }).stdout.trim()
  assert.equal(code('a.md\0docs/b c.png\0'), 'false')
  assert.equal(code('a.md\0b.ts\0'), 'true')
  assert.equal(code(''), 'true')
})

test('passes when every job succeeded', () => {
  assert.deepEqual(gateProblems(run()), [])
})

test('passes a docs-only run with every other job skipped', () => {
  assert.deepEqual(gateProblems(run({ outputs: docsOnly, results: allSkipped })), [])
})

test('passes a code change that skips only the filtered jobs', () => {
  const needs = run({ outputs: { pob2: 'false', pobcalc: 'false' }, results: { 'pob2-data': 'skipped', 'pob-calc': 'skipped' } })
  assert.deepEqual(gateProblems(needs), [])
})

test('a skip is only right when that job’s own filter said false', () => {
  for (const job of CONDITIONAL) {
    const flag = RUNS_WHEN[job]
    assert.deepEqual(gateProblems(run({ results: { [job]: 'skipped' } })), [`${job}: skipped`])
    assert.deepEqual(gateProblems(run({ outputs: { [flag]: 'false' }, results: { [job]: 'skipped' } })), [])
    const others = { code: 'false', pob2: 'false', pobcalc: 'false', [flag]: 'true' }
    assert.deepEqual(gateProblems(run({ outputs: others, results: { [job]: 'skipped' } })), [`${job}: skipped`])
  }
})

test('any failure or cancellation fails, docs-only or not', () => {
  for (const job of Object.keys(RUNS_WHEN)) {
    for (const result of ['failure', 'cancelled']) {
      for (const outputs of [{}, docsOnly]) {
        const problems = gateProblems(run({ outputs, results: { [job]: result } }))
        assert.ok(problems.includes(`${job}: ${result}`), `${job} ${result}`)
      }
    }
  }
})

test('fails when detection failed or gave no answer', () => {
  const failed = run({ results: { ...allSkipped, changes: 'failure' } })
  failed.changes.outputs = {}
  assert.ok(gateProblems(failed).includes('changes: failure'))
  assert.ok(gateProblems(run({ results: { changes: 'skipped' } })).includes('changes: skipped'))
  for (const value of ['', undefined, 'yes']) {
    const problems = gateProblems(run({ outputs: { code: value }, results: allSkipped }))
    assert.ok(problems.includes('changes gave no "code" answer'), String(value))
  }
})

test('fails on a missing job and holds an unknown one to success', () => {
  const missing = run()
  delete missing.e2e
  assert.deepEqual(gateProblems(missing), ['e2e: missing'])
  assert.deepEqual(gateProblems({ ...run(), extra: { result: 'skipped' } }), ['extra: skipped'])
  assert.ok(gateProblems(undefined).length > 0)
})

test('the gate mode exits 1 on a problem', () => {
  const gate = (needs) => spawnSync(process.execPath, [script, 'gate'], { env: { ...process.env, NEEDS: needs } }).status
  assert.equal(gate(JSON.stringify(run())), 0)
  assert.equal(gate(JSON.stringify(run({ results: { check: 'failure' } }))), 1)
  assert.notEqual(gate(''), 0)
})

test('ci-gate needs every other job in ci.yml and runs even after a failure', () => {
  const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8')
  const jobs = [...ci.slice(ci.indexOf('\njobs:')).matchAll(/^ {2}([\w-]+):\r?$/gm)].map((m) => m[1])
  const gate = ci.slice(ci.indexOf('\n  ci-gate:'))
  const needs = /needs: \[([^\]]*)\]/.exec(gate)[1].split(',').map((s) => s.trim())
  assert.deepEqual([...needs].sort(), jobs.filter((job) => job !== 'ci-gate').sort())
  assert.deepEqual([...needs].sort(), Object.keys(RUNS_WHEN).sort())
  assert.match(gate, /if: always\(\)/)
})
