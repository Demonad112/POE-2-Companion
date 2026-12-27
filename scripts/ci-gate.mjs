// The decisions behind CI's `changes` and `ci-gate` jobs (.github/workflows/ci.yml).
// Usage: git diff --name-only --no-renames -z A B | node scripts/ci-gate.mjs code     prints false for a docs-only change
//        NEEDS='${{ toJSON(needs) }}' node scripts/ci-gate.mjs gate                   exit 1 unless every job passed
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

/** Docs-only is any .md file, anything under docs/, or LICENSE. */
const isDocs = (file) => file.endsWith('.md') || file.startsWith('docs/') || file === 'LICENSE'

/** Whether the code jobs run. An empty list runs them: it is more likely a broken diff than a change with no files. */
export const needsCode = (files) => files.length === 0 || !files.every(isDocs)

/** Each job ci-gate needs, and the `changes` output that says whether it had to run. null: it always has to. */
export const RUNS_WHEN = {
  changes: null,
  check: 'code',
  'pob2-data': 'pob2',
  'pob-calc': 'pobcalc',
  'build-web': 'code',
  e2e: 'code',
}

/** Why the run fails, one line each; empty when it passes. `needs` is the workflow's needs context. */
export function gateProblems(needs) {
  const problems = []
  const changes = needs?.changes
  if (changes?.result !== 'success') problems.push(`changes: ${changes?.result ?? 'missing'}`)
  const outputs = changes?.outputs ?? {}
  for (const name of new Set(Object.values(RUNS_WHEN).filter(Boolean))) {
    if (outputs[name] !== 'true' && outputs[name] !== 'false') problems.push(`changes gave no "${name}" answer`)
  }
  for (const job of new Set([...Object.keys(RUNS_WHEN), ...Object.keys(needs ?? {})])) {
    if (job === 'changes') continue
    const result = needs?.[job]?.result ?? 'missing'
    if (result === 'success') continue
    const flag = RUNS_WHEN[job]
    if (result === 'skipped' && flag && outputs[flag] === 'false') continue
    problems.push(`${job}: ${result}`)
  }
  return problems
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2]
  if (mode === 'code') {
    console.log(needsCode(readFileSync(0, 'utf8').split('\0').filter(Boolean)))
  } else if (mode === 'gate') {
    const problems = gateProblems(JSON.parse(process.env.NEEDS))
    for (const problem of problems) console.error(`::error title=ci-gate::${problem}`)
    if (problems.length === 0) console.log('ci-gate: every job passed or was skipped for a reason')
    process.exitCode = problems.length > 0 ? 1 : 0
  } else {
    console.error('usage: node scripts/ci-gate.mjs code|gate')
    process.exitCode = 2
  }
}
