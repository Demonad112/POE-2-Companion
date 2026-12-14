#!/usr/bin/env node
// PreToolUse: refuse direct edits to generated data and the lockfile.
// A guardrail, not a lock: it sees only Edit/Write/MultiEdit, so a shell command can still write these files.
import { readFileSync } from 'node:fs'

let event
try { event = JSON.parse(readFileSync(0, 'utf8')) } catch { process.exit(0) }
const file = String(event?.tool_input?.file_path ?? '').replace(/\\/g, '/')
const generated = /(^|\/)packages\/data\/generated\//.test(file)
const lock = /(^|\/)package-lock\.json$/.test(file)
if (generated) {
  process.stderr.write(`Blocked: ${file} is generated; regenerate it with npm run pob2:sync and npm run data:build (AGENTS.md, PoB2 data extractor) instead of editing by hand.`)
  process.exit(2)
}
if (lock) {
  process.stderr.write('Blocked: package-lock.json is managed by npm; change package.json and run npm install instead of editing it by hand.')
  process.exit(2)
}
