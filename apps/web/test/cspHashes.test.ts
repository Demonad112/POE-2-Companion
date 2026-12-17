import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const script = resolve(__dirname, '../scripts/csp-hashes.mjs')
const headers = readFileSync(resolve(__dirname, '../public/_headers'), 'utf8')

const hash = (js: string) => `'sha256-${createHash('sha256').update(js).digest('base64')}'`
const page = (...scripts: string[]) =>
  `<!DOCTYPE html><html><head><meta charSet="utf-8"/><script src="/a.js"></script></head><body>${scripts.map((s) => `<script>${s}</script>`).join('')}</body></html>`

describe('scripts/csp-hashes.mjs', () => {
  let out = ''
  afterEach(() => rmSync(out, { recursive: true, force: true }))

  function build(files: Record<string, string>, env: Record<string, string> = {}) {
    out = mkdtempSync(join(tmpdir(), 'csp-'))
    for (const [name, body] of Object.entries(files)) {
      mkdirSync(join(out, name, '..'), { recursive: true })
      writeFileSync(join(out, name), body)
    }
    const run = () => execFileSync(process.execPath, [script, out], { env: { ...process.env, ...env }, stdio: 'pipe' })
    run()
    return run
  }
  const read = (name: string) => readFileSync(join(out, name), 'utf8')
  const metas = (name: string) => [...read(name).matchAll(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"\/>/g)].map((m) => m[1]!)

  it('gives each page a <meta> with its own hashes only, before its first script', () => {
    build({ _headers: headers, 'index.html': page('a()', 'shared()'), 'atlas/index.html': page('b()', 'shared()') })
    const home = metas('index.html')
    expect(home).toHaveLength(1)
    expect(home[0]).toContain("script-src 'self'")
    expect(home[0]).toContain('https://static.cloudflareinsights.com')
    expect(home[0]).not.toContain("'unsafe-inline'")
    expect(home[0]).toContain(hash('a()'))
    expect(home[0]).toContain(hash('shared()'))
    expect(home[0]).not.toContain(hash('b()'))
    expect(metas('atlas/index.html')[0]).toContain(hash('b()'))
    expect(read('index.html').indexOf('http-equiv')).toBeLessThan(read('index.html').indexOf('<script'))
    expect(read('_headers')).not.toContain('sha256-')
  })

  it('leaves one <meta> when run twice', () => {
    const again = build({ _headers: headers, 'index.html': page('a()') })
    again()
    expect(metas('index.html')).toHaveLength(1)
  })

  it('fails on a _headers line over 2,000 characters, which Cloudflare would ignore', () => {
    const long = `${headers}\n/x\n  X-Long: ${'y'.repeat(2000)}\n`
    expect(() => build({ _headers: long, 'index.html': page('a()') })).toThrow(/over Cloudflare's 2000/)
  })

  it('fails on a page with no inline script', () => {
    expect(() => build({ _headers: headers, 'index.html': page() })).toThrow(/no inline scripts/)
  })

  it("gives a page with no script at all script-src 'none' (the offline page)", () => {
    const plain = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Offline</title></head><body>x</body></html>'
    build({ _headers: headers, 'index.html': page('a()'), 'offline/index.html': plain })
    expect(metas('offline/index.html')).toEqual(["script-src 'none'"])
  })
})
