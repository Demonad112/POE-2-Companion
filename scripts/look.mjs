// Opens pages of the built or live site in Chromium, measures them and saves screenshots. Build apps/web first, or pass --base <url>.
// Usage: node scripts/look.mjs [--widths 390,1440] [--example] [--save file.json] [--engine] [--screens 3] [--out dir] <route>...
// Exit 0: nothing found. 1: something to look at. 2: it couldn't run.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'

const repo = resolve(import.meta.dirname, '..')
const stop = (message) => {
  console.error(`look: ${message}`)
  process.exit(2)
}

let args
try {
  args = parseArgs({
    allowPositionals: true,
    options: {
      base: { type: 'string' },
      widths: { type: 'string', default: '390,1440' },
      example: { type: 'boolean', default: false },
      save: { type: 'string' },
      engine: { type: 'boolean', default: false },
      out: { type: 'string' },
      screens: { type: 'string', default: '3' },
    },
  })
} catch (error) {
  stop(error.message)
}
const { values: opt, positionals } = args
const routes = (positionals.length ? positionals : ['/']).map((r) => r.replace(/^\/+/, ''))
const widths = opt.widths.split(',').map(Number)
if (widths.some((w) => !(w >= 200))) stop(`bad --widths ${opt.widths}`)
const screens = Number(opt.screens)
if (!(screens >= 1)) stop(`bad --screens ${opt.screens}`)
const save = opt.save && readFileSync(opt.save, 'utf8')
const out = opt.out ? resolve(opt.out) : mkdtempSync(join(tmpdir(), 'look-'))
mkdirSync(out, { recursive: true })

const freePort = () =>
  new Promise((done) => {
    const s = createServer().listen(0, () => {
      const { port } = s.address()
      s.close(() => done(port))
    })
  })

let server
let base = opt.base
if (!base) {
  if (!existsSync(join(repo, 'apps/web/out/index.html'))) stop('apps/web/out is missing. Build the site first (SKILL.md).')
  const port = await freePort()
  server = spawn(process.execPath, [join(repo, 'apps/web/e2e/serve.mjs')], { env: { ...process.env, E2E_PORT: String(port), E2E_BASE_PATH: '' } })
  await new Promise((ready, fail) => {
    server.stdout.once('data', ready)
    server.once('exit', (code) => fail(new Error(`serve.mjs stopped with ${code}`)))
  }).catch((error) => stop(error.message))
  base = `http://localhost:${port}`
}
base = base.replace(/\/*$/, '/')
const local = new URL(base).hostname === 'localhost'

/** Runs in the page. Returns the faults as lines of text. */
function measure(phone) {
  const found = []
  const cap = (kind, all) => {
    found.push(...all.slice(0, 8).map((line) => `${kind}: ${line}`))
    if (all.length > 8) found.push(`${kind}: and ${all.length - 8} more`)
  }
  const name = (el) => {
    const text = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)
    const cls = typeof el.className === 'string' && el.className ? `.${el.className.trim().split(/\s+/)[0]}` : ''
    return `<${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : cls}> "${text}"`
  }
  const shown = (el) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && el.getBoundingClientRect().width > 1
  const all = [...document.body.querySelectorAll('*')].filter((el) => !el.closest('svg') && shown(el))

  const doc = document.documentElement
  if (doc.scrollWidth > doc.clientWidth + 1) {
    const inScroller = (el) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return true
      return false
    }
    const wide = all.filter((el) => el.getBoundingClientRect().right + window.scrollX > doc.clientWidth + 1 && !inScroller(el))
    cap(`sideways scroll of ${doc.scrollWidth - doc.clientWidth}px`, wide.length ? wide.map(name) : ['cause not found'])
  }

  // Measured on the text itself: scrollWidth also counts the invisible tap area around .hit-area buttons.
  const ownText = (el) => [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim())
  const textWidth = (el) => {
    const boxes = ownText(el).flatMap((n) => {
      const range = document.createRange()
      range.selectNodeContents(n)
      return [...range.getClientRects()]
    })
    return boxes.length ? Math.max(...boxes.map((b) => b.right)) - Math.min(...boxes.map((b) => b.left)) : 0
  }
  cap('text wider than its box', all
    .filter((el) => el.clientWidth > 1 && !/auto|scroll/.test(getComputedStyle(el).overflowX))
    .map((el) => ({ el, text: Math.round(textWidth(el)) }))
    .filter(({ el, text }) => text > el.clientWidth + 1)
    .map(({ el, text }) => `${name(el)} ${text}px in ${el.clientWidth}px`))

  // Where a tap lands on the control, as tapArea in e2e/phone-layout.spec.ts: a control can be larger to a finger than it looks.
  const min = parseFloat(getComputedStyle(doc).getPropertyValue('--tap-min')) || 44
  const covered = []
  const small = []
  for (const el of document.querySelectorAll('a[href], button, input, select, textarea, summary, [role="tab"], [role="button"]')) {
    if (!shown(el) || el.disabled) continue
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })
    const r = el.getBoundingClientRect()
    const [x, y] = [r.left + r.width / 2, r.top + r.height / 2]
    const mine = (px, py) => {
      const hit = document.elementFromPoint(px, py)
      return !!hit && (el.contains(hit) || !!hit.closest('label')?.contains(el))
    }
    // A link or term inside a sentence can't be 44px tall, and a wrapped one has its centre outside it. Icons beside text still count.
    const word = el.textContent.trim().length > 2 && ownText(el.parentElement).length > 0
    if (word || getComputedStyle(el).display === 'inline') continue
    if (!mine(x, y)) {
      covered.push(name(el))
      continue
    }
    if (!phone) continue
    const reach = (dx, dy) => {
      let n = 0
      while (n < min && mine(x + dx * (n + 1), y + dy * (n + 1))) n++
      return n
    }
    const w = reach(-1, 0) + reach(1, 0) + 1
    const h = reach(0, -1) + reach(0, 1) + 1
    if (w < min - 1 || h < min - 1) small.push(`${name(el)} ${w}x${h}px, under ${min}`)
  }
  cap('covered at its centre', covered)
  cap('small tap target', small)
  window.scrollTo({ top: 0, behavior: 'instant' })
  return found
}

async function look(browser, route, width) {
  const phone = width < 800
  const height = phone ? 844 : 900
  const context = await browser.newContext({ viewport: { width, height }, isMobile: phone, hasTouch: phone, reducedMotion: 'no-preference' })
  const found = []
  const shots = []
  let unseen = 0
  try {
    const page = await context.newPage()
    page.on('pageerror', (e) => found.push(`page error: ${e.message}`))
    page.on('console', (m) => {
      if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) found.push(`console error: ${m.text().slice(0, 300)}`)
    })
    page.on('response', (r) => {
      if (r.status() >= 400 && r.url().startsWith(base)) found.push(`HTTP ${r.status()}: ${r.url()}`)
    })
    // Keep the PoB engine loading, as on a player's first visit: it needs 25 s and 500 MB, and a refused one adds a notice.
    if (!opt.engine) await page.route(/\/pob-calc\//, () => {})
    await page.addInitScript(([json]) => {
      if (localStorage.getItem('look-seeded')) return
      localStorage.setItem('look-seeded', '1')
      // Headless Chromium reads as a weak device, which switches effects off (e2e/fixtures.ts does the same).
      localStorage.setItem('poe2-fx-tier', JSON.stringify({ v: 1, choice: 'full', auto: 'full' }))
      if (json) localStorage.setItem('poe2-endgame-companion:v1', json)
    }, [save])

    const response = await page.goto(base + route, { waitUntil: 'load', timeout: 45_000 })
    if (!response?.ok()) found.push(`the page itself answered ${response?.status()}`)
    await page.locator('main').first().waitFor({ timeout: 15_000 })
    if (opt.example) {
      await page.getByRole('button', { name: 'Try an example character' }).first().click()
      await page.locator('[data-next-steps]:not([data-pending])').waitFor({ timeout: 30_000 })
    }
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(600) // entrance animations; some never end, so there is nothing to wait for
    const file = (n) => join(out, `${route.replace(/[^\w-]+/g, '_').replace(/_$/, '') || 'home'}-${width}-${n}.png`)
    const total = await page.evaluate(() => document.documentElement.scrollHeight)
    for (let n = 1, y = 0; n <= screens && (n === 1 || y < total); n++, y += height - 120) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y)
      await page.screenshot({ path: file(n) })
      shots.push(file(n))
      unseen = Math.max(0, total - y - height)
    }
    found.push(...(await page.evaluate(measure, phone)))
  } catch (error) {
    found.push(`could not finish: ${error.message.split('\n')[0]}`)
  } finally {
    await context.close()
  }
  return { title: `/${route} at ${width}px`, found: [...new Set(found)], shots, unseen }
}

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || ['/opt/pw-browsers/chromium'].find(existsSync)
const proxy = !local && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined
let failed = false
let browser
try {
  browser = await chromium.launch({ executablePath, proxy })
  const jobs = routes.flatMap((route) => widths.map((width) => ({ route, width })))
  const results = []
  let next = 0
  await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, async () => {
    while (next < jobs.length) {
      const i = next++
      results[i] = await look(browser, jobs[i].route, jobs[i].width)
    }
  }))
  for (const { title, found, shots, unseen } of results) {
    failed ||= found.length > 0
    console.log(`\n${found.length ? 'LOOK' : 'ok  '} ${title}`)
    for (const line of found) console.log(`  - ${line}`)
    for (const shot of shots) console.log(`  ${shot}`)
    if (unseen) console.log(`  (${unseen}px further down not photographed: use --screens)`)
  }
} catch (error) {
  console.error(`look: ${error.message}`)
  process.exitCode = 2
} finally {
  await browser?.close()
  server?.kill()
}
if (failed) process.exitCode ??= 1
