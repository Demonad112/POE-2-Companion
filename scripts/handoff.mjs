// The "Handoff" section of a PR description, and how issue labels sort open work. Shared by the session hooks.
// Usage: npm run handoff             what is open, read from GitHub (.claude/hooks/session-summary.mjs)
//        npm run handoff -- check    exit 1 unless this branch's open PR has a complete, current Handoff
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { checkMessages } from './check-claude-setup.mjs'
import { needsCode } from './ci-gate.mjs'

export const PARTS = { done: 'Done', next: 'Next', blocked: 'Blocked', notVerified: 'Not verified' }
const PRIORITIES = ['priority: high', 'priority: medium', 'priority: low']

const withoutComments = (body) => String(body ?? '').replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?(?:-->|$)/g, '')

/** Blank for lines in fenced code, so an example of the section is not read as one. */
function visibleLines(body) {
  let fence = null
  return withoutComments(body).split('\n').map((line) => {
    const mark = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1]
    if (fence) {
      if (mark && mark[0] === fence[0] && mark.length >= fence.length) fence = null
      return ''
    }
    if (mark) fence = mark
    return mark ? '' : line
  })
}

/** Top-level bullets, one string each. Nested bullets and wrapped lines join theirs; loose text is an item too. */
function items(lines) {
  const out = []
  let open = false
  for (const line of lines) {
    const text = line.trim().replace(/^(?:[-*+]|\d+[.)])(?:\s+|$)/, '').replace(/^\[[ xX]\]\s+/, '')
    if (!text) {
      open = open && line.trim() !== ''
      continue
    }
    const bullet = /^ ?(?:[-*+]|\d+[.)])\s/.test(line)
    if (bullet || (!open && !/^\s{2,}/.test(line)) || out.length === 0) out.push(text)
    else out[out.length - 1] += ` ${text}`
    open = true
  }
  return out
}

const isNone = (list) => list.length === 1 && /^\W*(?:none|n\/a)\W*$/i.test(list[0])

/**
 * The section, or null when there is none. A part that is missing is undefined, an empty one is null and "None." is [].
 * @returns {null | { updatedFor: string | null, done?: string[] | null, next?: string[] | null, blocked?: string[] | null, notVerified?: string[] | null }}
 */
export function parseHandoff(body) {
  const lines = visibleLines(body)
  const start = lines.findIndex((l) => /^## +handoff\s*#*\s*$/i.test(l))
  if (start < 0) return null
  const rest = lines.slice(start + 1)
  const end = rest.findIndex((l) => /^#{1,2} /.test(l) || /^ {0,3}(?:-{3,}|\*{3,}|_{3,})\s*$/.test(l) || /^🤖 Generated with/u.test(l))
  const section = end < 0 ? rest : rest.slice(0, end)
  const out = { updatedFor: null }
  let part = null
  const text = {}
  for (const line of section) {
    const heading = /^###+ +(.+?)\s*#*\s*$/.exec(line)
    if (heading) {
      part = Object.keys(PARTS).find((k) => PARTS[k].toLowerCase() === heading[1].toLowerCase()) ?? null
      if (part) text[part] ??= []
    } else if (part) text[part].push(line)
    else out.updatedFor ??= /^\W*updated for\W+([0-9a-f]{7,40})\b/i.exec(line)?.[1].toLowerCase() ?? null
  }
  for (const [key, partLines] of Object.entries(text)) {
    const list = items(partLines)
    out[key] = list.length === 0 ? null : isNone(list) ? [] : list
  }
  return out
}

/** `#12` in this repository. Not `owner/name#12`, and not a colour such as `#86ccf7`. */
export const issueRefs = (text) => [...String(text).matchAll(/(?<![\w/])#(\d+)\b/g)].map((m) => Number(m[1]))

/** Issues that merging the PR closes. */
export const closes = (body) =>
  new Set([...withoutComments(body).matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):? +#(\d+)\b/gi)].map((m) => Number(m[1])))

/** Everything still open in the section: what has to be an issue before a merge. */
const leftOver = (handoff) => ['next', 'blocked'].flatMap((key) => (handoff?.[key] ?? []).map((item) => ({ key, item })))

/**
 * Why the description fails, one line each.
 * @param {{ draft: boolean, docsOnly?: boolean, openIssues?: Set<number> }} pr openIssues: the owner's, for a ready PR
 */
export function handoffProblems(body, { draft, docsOnly = false, openIssues = new Set() }) {
  const handoff = parseHandoff(body)
  if (!handoff) {
    return docsOnly ? [] : ['the PR description has no "## Handoff" section. Copy it from .github/pull_request_template.md.']
  }
  const problems = []
  if (!handoff.updatedFor) problems.push('"Updated for:" needs the short sha of the commit the Handoff describes.')
  for (const [key, name] of Object.entries(PARTS)) {
    if (handoff[key] === undefined) problems.push(`"${name}" is missing from the Handoff.`)
    else if (handoff[key] === null) problems.push(`"${name}" is empty. Write "None." if there is nothing.`)
  }
  if (draft) return problems
  const closed = closes(body)
  for (const { key, item } of leftOver(handoff)) {
    if (issueRefs(item).some((n) => openIssues.has(n) && !closed.has(n))) continue
    problems.push(`${PARTS[key]}: "${item.slice(0, 80)}" names no open issue. Make one and add its #number, so merging doesn't lose it.`)
  }
  return problems
}

const labelsOf = (issue) => (issue.labels ?? []).map((l) => (typeof l === 'string' ? l : l.name))
export const priorityOf = (issue) => PRIORITIES.find((p) => labelsOf(issue).includes(p)) ?? null

/** Open issues by what has to happen: `blocked` wins, then the owner, then an agent. Unlabelled ones aren't picked yet. */
export function bucketIssues(issues) {
  const out = { next: [], owner: [], blocked: [], backlog: [] }
  for (const issue of issues) {
    const has = (name) => labelsOf(issue).includes(name)
    out[has('blocked') ? 'blocked' : has('ready-for-human') ? 'owner' : has('ready-for-agent') ? 'next' : 'backlog'].push(issue)
  }
  const rank = (issue) => (PRIORITIES.indexOf(priorityOf(issue)) + PRIORITIES.length + 1) % (PRIORITIES.length + 1)
  for (const list of Object.values(out)) list.sort((a, b) => rank(a) - rank(b) || a.number - b.number)
  return out
}

/** The "Waiting for:" line of a blocked issue, or null. */
export const waitingFor = (body) => /^\W*waiting for[:*\s]+(.+)$/im.exec(withoutComments(body))?.[1].trim() ?? null

/** The plan issue a batch belongs to, from its "Part of: #n" line, or null. */
export const partOf = (body) => Number(/^\W*part of\W+#(\d+)\b/im.exec(withoutComments(body))?.[1]) || null

const TRIAL_DAYS = 30

/** Lessons in a .claude/rules/learned-*.md file that no check covers and that are due for a keep-or-drop answer. */
export function overdueLessons(text, now = new Date()) {
  return [...text.matchAll(/^- (\((\d{4}-\d\d-\d\d)[^)]*\) .*?)\s*On trial\.\s*$/gm)]
    .filter((m) => now - new Date(m[2]) > TRIAL_DAYS * 86_400_000)
    .map((m) => m[1])
}

/** `owner/name` from a git remote URL, a cloud session's proxy URL included. */
export function repoSlug(url) {
  const m = /[/:]([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(String(url ?? '').trim())
  return m ? `${m[1]}/${m[2]}` : null
}

const root = resolve(import.meta.dirname, '..')

/** A program's result. `out` is null when it failed. */
export function run(file, ...args) {
  const env = { ...process.env, GH_PROMPT_DISABLED: '1', GIT_TERMINAL_PROMPT: '0' }
  const r = spawnSync(file, args, { cwd: root, env, encoding: 'utf8', timeout: 6000, maxBuffer: 1 << 24 })
  return { out: r.status === 0 ? r.stdout.trim() : null, err: String(r.stderr ?? '') }
}

function api(path) {
  const { out, err } = run('gh', 'api', path)
  try {
    return { data: JSON.parse(out ?? ''), err }
  } catch {
    return { data: null, err }
  }
}

/**
 * What is wrong with the Handoff of this branch's open PR, read from GitHub as it is now.
 * @returns {{ error: string } | { pr: null } | { pr: object, slug: string, problems: string[] }} pr null: there is none to check
 */
export function branchHandoff() {
  const branch = run('git', 'branch', '--show-current').out
  const slug = repoSlug(run('git', 'remote', 'get-url', 'origin').out)
  if (!slug || !branch || branch === 'main') return { pr: null }
  const owner = slug.split('/')[0].toLowerCase()
  const byOwner = (item) => item.user?.login?.toLowerCase() === owner
  const { data: pulls } = api(`repos/${slug}/pulls?state=open&head=${owner}:${encodeURIComponent(branch)}`)
  if (!Array.isArray(pulls)) return { error: "could not reach GitHub, so the PR's Handoff was not checked." }
  const pr = pulls[0]
  if (!pr || !byOwner(pr)) return { pr: null }

  const openIssues = new Set()
  if (!pr.draft) {
    for (const n of new Set(leftOver(parseHandoff(pr.body)).flatMap(({ item }) => issueRefs(item)))) {
      const { data: issue, err } = api(`repos/${slug}/issues/${n}`)
      // Only "no such issue" is an answer. Anything else must not read as a missing issue.
      if (!issue && !/HTTP (?:404|410)/.test(err)) return { error: `could not read issue #${n}, so the PR's Handoff was not checked.` }
      if (issue?.state === 'open' && !issue.pull_request && byOwner(issue)) openIssues.add(n)
    }
  }
  const files = run('git', 'diff', '--name-only', '--no-renames', '-z', `origin/${pr.base.ref}...HEAD`).out
  const docsOnly = files !== null && !needsCode(files.split('\0').filter(Boolean))
  const problems = [
    ...checkMessages(`${pr.title}\n${pr.body ?? ''}`),
    ...handoffProblems(pr.body, { draft: pr.draft, docsOnly, openIssues }),
  ]
  const described = parseHandoff(pr.body)?.updatedFor
  if (described && !pr.head.sha.startsWith(described)) {
    problems.push(`it describes ${described}, and the branch is at ${pr.head.sha.slice(0, 7)}.`)
  }
  return { pr, slug, problems }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === 'check') {
    const { error, pr, problems = [] } = branchHandoff()
    if (error) console.error(`handoff: ${error}`)
    else if (!pr) console.log('handoff: this branch has no open PR, so there is no Handoff to check.')
    else if (problems.length === 0) console.log(`handoff: #${Number(pr.number)} is complete.`)
    for (const problem of problems) console.error(`handoff: ${problem}`)
    process.exitCode = error || problems.length > 0 ? 1 : 0
  } else if (process.argv[2]) {
    console.error('usage: npm run handoff [-- check]')
    process.exitCode = 2
  } else {
    // Not awaited: that file imports this one, so waiting here would never end.
    import('../.claude/hooks/session-summary.mjs').then(({ print }) => print())
  }
}
