// F6: a first-load JavaScript budget per page. For every out/**/index.html (and 404.html) this sums the gzip size of
// the JavaScript the page loads before any interaction: each <script src> and <link rel="preload|modulepreload"
// as="script"> pointing into _next/, counted once. Chunks loaded later (dynamic imports, workers, the PoB engine) and the
// noModule polyfill are not first-load and are left out. Fails if any page is over its line in js-budget.json, or if a page has no line, so
// a new page gets a budget when it is added.
//
//   node scripts/js-budget.mjs [outDir] [budgetFile]            check
//   node scripts/js-budget.mjs [outDir] [budgetFile] --update   rewrite the budget to today's sizes + 5%
//
// The arguments are for test/jsBudget.test.ts; CI runs it with none after `npm run build`.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { gzipSync } from 'node:zlib'

const HEADROOM = 1.05
const args = process.argv.slice(2)
const update = args.includes('--update')
const [outArg, budgetArg] = args.filter((a) => a !== '--update')
const out = resolve(outArg ?? join(import.meta.dirname, '..', 'out'))
const budgetPath = resolve(budgetArg ?? join(import.meta.dirname, '..', 'js-budget.json'))

function* htmlFiles(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    // 404/ and _not-found/ are Next's copies of 404.html, which is the one the Worker serves.
    if (e.name === '_next' || (dir === out && (e.name === '404' || e.name === '_not-found'))) continue
    const p = join(dir, e.name)
    if (e.isDirectory()) yield* htmlFiles(p)
    else if (e.name === 'index.html' || (dir === out && e.name === '404.html')) yield p
  }
}

/** The page's route: `/`, `/character/`, `/404`. */
const routeOf = (file) => {
  const rel = relative(out, file).split(sep).join('/')
  if (rel === '404.html') return '/404'
  return `/${rel.replace(/index\.html$/, '')}`
}

/** First-load script URLs as written in the HTML, base path included. */
function scriptUrls(html) {
  const urls = new Set()
  for (const [tag] of html.matchAll(/<(?:script|link)\b[^>]*>/g)) {
    const isScript = tag.startsWith('<script')
    // Only browsers too old for this site download a noModule script.
    if (isScript && /\snomodule\b/i.test(tag)) continue
    if (!isScript && !(/\brel="(?:modulepreload|preload)"/.test(tag) && /\bas="script"/.test(tag))) continue
    const url = /\b(?:src|href)="([^"]+\.js)(?:\?[^"]*)?"/.exec(tag)?.[1]
    if (url?.includes('/_next/')) urls.add(url)
  }
  return urls
}

const gzSize = new Map()
function gzipBytes(url) {
  // Strip any base path: everything from _next/ on is the file under out/.
  const file = join(out, url.slice(url.indexOf('_next/')))
  let size = gzSize.get(file)
  if (size === undefined) {
    const buf = readFileSync(file)
    size = gzipSync(buf, { level: 9 }).length
    gzSize.set(file, size)
  }
  return size
}

const sizes = {}
for (const file of htmlFiles(out)) {
  const urls = scriptUrls(readFileSync(file, 'utf8'))
  // A page with no scripts (the static /offline/ page) gets a 0 budget, so JS added to it later fails.
  sizes[routeOf(file)] = [...urls].reduce((sum, url) => sum + gzipBytes(url), 0)
}
const routes = Object.keys(sizes).sort()
if (!routes.some((r) => sizes[r] > 0)) throw new Error(`js-budget: no page under ${out} loads _next scripts; is it a Next export?`)

const kb = (n) => `${(n / 1024).toFixed(1)} KB`

if (update) {
  const budget = Object.fromEntries(routes.map((r) => [r, Math.ceil((sizes[r] * HEADROOM) / 1024) * 1024]))
  writeFileSync(budgetPath, `${JSON.stringify({ unit: 'gzip bytes', headroom: HEADROOM, routes: budget }, null, 2)}\n`)
  console.log(`js-budget: wrote ${routes.length} routes to ${budgetPath}`)
  process.exit(0)
}

const budget = JSON.parse(readFileSync(budgetPath, 'utf8')).routes
const failures = []
for (const r of routes) {
  const limit = budget[r]
  const line = `${r.padEnd(16)} ${kb(sizes[r]).padStart(10)} / ${limit === undefined ? 'no budget' : kb(limit)}`
  console.log(line)
  if (limit === undefined) failures.push(`${r} has no budget line`)
  else if (sizes[r] > limit) failures.push(`${r} is ${kb(sizes[r])} gzip, over its ${kb(limit)} budget`)
}
for (const r of Object.keys(budget)) if (!(r in sizes)) failures.push(`${r} is in the budget but was not built`)

if (failures.length) {
  console.error(`\njs-budget: ${failures.join('; ')}.`)
  console.error('If the growth is intended, run `npm run js-budget -w @poe2/web -- --update` after a build and commit js-budget.json.')
  process.exit(1)
}
console.log(`\njs-budget: ${routes.length} pages within budget.`)
