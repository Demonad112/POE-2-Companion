#!/usr/bin/env node
// Stop: if packages/core/src changed since the last build, rebuild core once at the end of the turn so apps/web
// (which resolves @poe2/core to dist/) does not typecheck against stale output. Rebuilding after every edit was slow
// and failed on each half-finished step of a multi-file change.
import { spawnSync } from 'node:child_process'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

let event
try { event = JSON.parse(readFileSync(0, 'utf8')) } catch { process.exit(0) }
// A failed build blocks the stop once so Claude can fix it; if Claude stops again, let it, so this never loops.
if (event?.stop_hook_active) process.exit(0)

const root = process.env.CLAUDE_PROJECT_DIR || event?.cwd || process.cwd()

function newest(dir) {
  let max = 0
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    const time = entry.isDirectory() ? newest(path) : statSync(path).mtimeMs
    if (time > max) max = time
  }
  return max
}

let srcTime
try { srcTime = newest(join(root, 'packages/core/src')) } catch { process.exit(0) }
let distTime = 0
try { distTime = newest(join(root, 'packages/core/dist')) } catch { /* never built: build now */ }
if (srcTime <= distTime) process.exit(0)

// shell: true so Windows can run npm.cmd; one fixed string, so no args to escape.
const r = spawnSync('npm run build -w @poe2/core', { cwd: root, encoding: 'utf8', shell: true })
if (r.status !== 0) {
  process.stderr.write(`core build failed (packages/core/src changed this turn):\n${(r.error?.message || '') + (r.stdout || '') + (r.stderr || '')}`.slice(-4000))
  process.exit(2)
}
