#!/usr/bin/env node
// PostToolUse: after an edit under packages/core/src, rebuild core so apps/web
// (which resolves @poe2/core to dist/) does not typecheck against stale output.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

let event
try { event = JSON.parse(readFileSync(0, 'utf8')) } catch { process.exit(0) }
const file = String(event?.tool_input?.file_path ?? '').replace(/\\/g, '/')
if (!/(^|\/)packages\/core\/src\//.test(file)) process.exit(0)

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd()
// shell: true so Windows can run npm.cmd; one fixed string, so no args to escape.
const r = spawnSync('npm run build -w @poe2/core', { cwd: root, encoding: 'utf8', shell: true })
if (r.status !== 0) {
  process.stderr.write(`core build failed after editing ${file}:\n${(r.error?.message || '') + (r.stdout || '') + (r.stderr || '')}`.slice(-4000))
  process.exit(2)
}
