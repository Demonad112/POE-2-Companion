// Checks the Claude setup for mistakes made here before. Each check names the commit that made it.
// Usage: node scripts/check-claude-setup.mjs [settings.json]           the settings file, and the files in checkFiles
//        git log --format=%B A..B | node scripts/check-claude-setup.mjs --messages   commit messages or PR text
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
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

const LESSON = /^- \(\d{4}-\d\d-\d\d(?:, #\d+)*\) .*(?:Check: .+|On trial\.)$/

/**
 * STATE.md and its fragments grew until nobody read them and then went stale (e66c341 fixed it by hand). Open work is in
 * GitHub issues now, and the files that took over the rest have a limit. Over it: cut or split by topic, don't raise it.
 * @param files repository paths  @param read a path's text
 */
export function checkFiles(files, read) {
  const problems = []
  const back = files.filter((file) => /^(?:STATE\.md$|docs\/state\/)/i.test(file))
  if (back.length > 0) {
    problems.push(`${back.join(', ')} came back. Put open work in an issue, status in the PR's Handoff, decisions in docs/decisions.md.`)
  }
  for (const file of files) {
    const learned = /^\.claude\/rules\/learned-.*\.md$/.test(file)
    const max = learned ? 4000 : /^docs\/(?:decisions|site)\.md$/.test(file) ? 12_000 : null
    if (max === null) continue
    const text = read(file)
    if (text.length > max) problems.push(`${file} has ${text.length} characters, over ${max}. Cut what no longer helps.`)
    if (!learned) continue
    const lessons = text.replace(/^---\n[\s\S]*?\n---\n/, '').split('\n').filter((line) => line.startsWith('- '))
    for (const line of lessons) {
      if (!LESSON.test(line)) problems.push(`${file}: "${line.slice(0, 60)}" must be "- (YYYY-MM-DD, #PR) … Check: <test>" or end with "On trial."`)
    }
    // This one loads in every session.
    if (file.endsWith('/learned-workflow.md') && lessons.length > 10) problems.push(`${file} has ${lessons.length} lessons, over 10.`)
  }
  return problems
}

const repoFiles = () =>
  execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { encoding: 'utf8', maxBuffer: 1 << 26 })
    .split('\0').filter((file) => file && existsSync(file))

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = process.argv[2]
  const problems =
    arg === '--messages'
      ? checkMessages(readFileSync(0, 'utf8'))
      : [
          ...checkSettings(readFileSync(arg ?? '.claude/settings.json', 'utf8')),
          ...checkFiles(repoFiles(), (file) => readFileSync(file, 'utf8')),
        ]
  for (const problem of problems) console.error(`check-claude-setup: ${problem}`)
  process.exitCode = problems.length > 0 ? 1 : 0
}
