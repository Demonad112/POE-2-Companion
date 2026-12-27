// Checks the Claude setup for mistakes made here before. Each check names the commit that made it.
// Usage: node scripts/check-claude-setup.mjs [settings.json]           the settings file
//        git log --format=%B A..B | node scripts/check-claude-setup.mjs --messages   commit messages or PR text
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function checkSettings(text) {
  let settings
  try {
    settings = JSON.parse(text)
  } catch (error) {
    // 263f424: a missing brace switched off every permission rule for three days.
    return [`the settings file does not parse, so Claude Code ignores all of it: ${error.message}`]
  }
  const problems = []
  // b034157: cloud sessions don't load plugins a repository declares, so the UI skills were silently missing there.
  for (const key of ['enabledPlugins', 'extraKnownMarketplaces']) {
    if (Object.keys(settings[key] ?? {}).length > 0) {
      problems.push(`${key} is set, but cloud sessions skip it. Put skills in .claude/skills/ instead.`)
    }
  }
  // Before 023d8c0, session links went into the public history.
  if (settings.attribution?.sessionUrl !== false) {
    problems.push('attribution.sessionUrl must be false, or session links go into public commits and PRs.')
  }
  return problems
}

export function checkMessages(text) {
  return /claude\.ai\/code\/session_\w+/.test(text)
    ? ['a commit message or the PR text holds a Claude session link. Remove it: this repo is public.']
    : []
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = process.argv[2]
  const problems =
    arg === '--messages'
      ? checkMessages(readFileSync(0, 'utf8'))
      : checkSettings(readFileSync(arg ?? '.claude/settings.json', 'utf8'))
  for (const problem of problems) console.error(`check-claude-setup: ${problem}`)
  process.exitCode = problems.length > 0 ? 1 : 0
}
