import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { afterEach, describe, expect, it } from 'vitest'

const script = resolve(__dirname, '../scripts/js-budget.mjs')

// Two pages sharing one chunk; the character page also preloads its own. The base path must not matter.
const SHARED = 'console.log("shared");'.repeat(200)
const OWN = 'console.log("character only");'.repeat(400)
const gz = (s: string) => gzipSync(Buffer.from(s), { level: 9 }).length

describe('scripts/js-budget.mjs (F6)', () => {
  let dir = ''
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  function site() {
    dir = mkdtempSync(join(tmpdir(), 'js-budget-'))
    const out = join(dir, 'out')
    const files: Record<string, string> = {
      '_next/static/chunks/shared.js': SHARED,
      '_next/static/chunks/own.js': OWN,
      'index.html': '<html><head><script src="/Repo/_next/static/chunks/shared.js" async=""></script></head></html>',
      'character/index.html':
        '<html><head><link rel="preload" as="script" fetchPriority="low" href="/Repo/_next/static/chunks/own.js"/>' +
        '<script src="/Repo/_next/static/chunks/shared.js" async=""></script>' +
        '<script src="/Repo/_next/static/chunks/own.js" async=""></script>' +
        '<link rel="preload" href="/Repo/fonts/a.woff2" as="font"/></head></html>',
      '404.html': '<html><head><script src="/_next/static/chunks/shared.js"></script></head></html>',
    }
    for (const [path, body] of Object.entries(files)) {
      mkdirSync(dirname(join(out, path)), { recursive: true })
      writeFileSync(join(out, path), body)
    }
    return { out, budget: join(dir, 'js-budget.json') }
  }

  const run = (out: string, budget: string, ...extra: string[]) =>
    spawnSync(process.execPath, [script, out, budget, ...extra], { encoding: 'utf8' })

  it('--update writes each page at its gzip size plus 5%, rounded up to a KB, counting a chunk once', () => {
    const { out, budget } = site()
    expect(run(out, budget, '--update').status).toBe(0)
    const { routes } = JSON.parse(readFileSync(budget, 'utf8'))
    const kb = (n: number) => Math.ceil((n * 1.05) / 1024) * 1024
    expect(routes).toEqual({ '/': kb(gz(SHARED)), '/404': kb(gz(SHARED)), '/character/': kb(gz(SHARED) + gz(OWN)) })
  })

  it('leaves out a noModule script, which no browser that runs the site downloads', () => {
    const { out, budget } = site()
    // Random bytes don't compress, so counting this file would change the rounded budget.
    writeFileSync(join(out, '_next/static/chunks/old.js'), randomBytes(8192))
    writeFileSync(join(out, 'index.html'), '<script src="/_next/static/chunks/shared.js"></script><script src="/_next/static/chunks/old.js" noModule=""></script>')
    run(out, budget, '--update')
    expect(JSON.parse(readFileSync(budget, 'utf8')).routes['/']).toBe(Math.ceil((gz(SHARED) * 1.05) / 1024) * 1024)
  })

  it('passes within budget and fails once a page is over it', () => {
    const { out, budget } = site()
    run(out, budget, '--update')
    expect(run(out, budget).status).toBe(0)
    const data = JSON.parse(readFileSync(budget, 'utf8'))
    data.routes['/character/'] = gz(SHARED)
    writeFileSync(budget, JSON.stringify(data))
    const res = run(out, budget)
    expect(res.status).toBe(1)
    expect(res.stderr).toMatch(/\/character\/ is .* over its/)
  })

  it('fails when a built page has no budget line, or a budget line has no page', () => {
    const { out, budget } = site()
    writeFileSync(budget, JSON.stringify({ routes: { '/': 1e6, '/404': 1e6, '/gone/': 1e6 } }))
    const res = run(out, budget)
    expect(res.status).toBe(1)
    expect(res.stderr).toContain('/character/ has no budget line')
    expect(res.stderr).toContain('/gone/ is in the budget but was not built')
  })
})
