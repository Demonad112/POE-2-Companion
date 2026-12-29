import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('Cloudflare _headers', () => {
  const csp = readFileSync(resolve(__dirname, '../public/_headers'), 'utf8')
    .split('\n')
    .find((l) => l.trim().startsWith('Content-Security-Policy:'))

  const connect = /connect-src ([^;]+)/.exec(csp ?? '')?.[1].split(/\s+/) ?? []

  // The import proxy is opt-in (src/lib/proxy.ts): scripts/csp-hashes.mjs adds its origin at build when
  // NEXT_PUBLIC_NINJA_PROXY_BASE is set, so the checked-in policy names no third-party host for it.
  it('hard-codes no import proxy host', () => {
    expect(connect.filter((s) => /vercel\.app|ninja-proxy/.test(s))).toEqual([])
  })

  // Cloudflare Web Analytics: Cloudflare injects the beacon script, which then posts to cloudflareinsights.com.
  it('allows the Cloudflare Web Analytics beacon', () => {
    const scriptSrc = /script-src ([^;]+)/.exec(csp ?? '')?.[1].split(/\s+/) ?? []
    expect(scriptSrc).toContain('https://static.cloudflareinsights.com')
    expect(connect).toContain('https://cloudflareinsights.com')
  })

  // WQA1-1: inline scripts run by hash only, through the <meta> CSP scripts/csp-hashes.mjs gives each page
  // (cspHashes.test.ts). The header must leave them to it: a hash here would switch 'unsafe-inline' off.
  it('leaves inline script hashes to the per-page <meta>', () => {
    const scriptSrc = /script-src ([^;]+)/.exec(csp ?? '')?.[1].split(/\s+/) ?? []
    expect(scriptSrc).toContain("'self'")
    expect(scriptSrc).toContain("'unsafe-inline'")
    expect(scriptSrc.filter((s) => /^'(sha\d+|nonce)-/.test(s))).toEqual([])
  })

  // The browser PoB engine (src/lib/pobEngineBrowser.ts) compiles its WebAssembly; without this Chromium refuses it.
  // 'wasm-unsafe-eval' allows WebAssembly compilation only, not JavaScript eval.
  it("allows WebAssembly for the browser PoB engine, and no JavaScript eval", () => {
    const scriptSrc = /script-src ([^;]+)/.exec(csp ?? '')?.[1].split(/\s+/) ?? []
    expect(scriptSrc).toContain("'wasm-unsafe-eval'")
    expect(scriptSrc).not.toContain("'unsafe-eval'")
    expect(/worker-src ([^;]+)/.exec(csp ?? '')?.[1].split(/\s+/)).toContain("'self'")
  })

  // CF-01: unhashed images and icons get a day of caching. The manifest and HTML stay on revalidate; data JSON is immutable (versioned URL).
  describe('cache rules', () => {
    const rules = new Map<string, string[]>()
    let current = ''
    for (const line of readFileSync(resolve(__dirname, '../public/_headers'), 'utf8').split('\n')) {
      if (/^\S/.test(line)) rules.set((current = line.trim()), [])
      else if (line.trim()) rules.get(current)?.push(line.trim())
    }

    it.each(['/images/*', '/icons/*', '/icon-*', '/icon.svg', '/apple-touch-icon.png', '/favicon.ico'])('%s is cached for a day', (path) => {
      expect(rules.get(path)).toContain('Cache-Control: public, max-age=86400, stale-while-revalidate=604800')
    })

    it('leaves the manifest on revalidate', () => {
      expect(rules.has('/manifest.webmanifest')).toBe(false)
    })

    // Data is fetched as <file>.json?v=<data fingerprint> (lib/basePath dataUrl), so a new deploy is a new URL.
    it('caches data JSON forever, as the fetch URL carries the data version', () => {
      expect(rules.get('/*.json')).toContain('Cache-Control: public, max-age=31536000, immutable')
    })

    // The folder is named by the release tarball's sha256 (scripts/fetch-pob-calc.mjs releaseId), so a new release is a new URL.
    it('caches the browser PoB engine forever, as its folder carries the release hash', () => {
      expect(rules.get('/pob-calc/*')).toContain('Cache-Control: public, max-age=31536000, immutable')
    })

    // Workers applies every matching rule, in byte order of its pattern, and joins a repeated header with a comma.
    it.each(['/pob-calc/abc/manifest.json', '/pob-calc/abc/pob.wasm', '/passive-tree.json'])('%s gets one Cache-Control', (path) => {
      const matches = (pattern: string) => new RegExp(`^${pattern.replace(/[.+?]/g, '\\$&').replace(/\*/g, '.*')}$`).test(path)
      let values: string[] = []
      for (const pattern of [...rules.keys()].filter(matches).sort()) {
        const lines = rules.get(pattern)!
        if (lines.includes('! Cache-Control')) values = []
        values.push(...lines.filter((l) => l.startsWith('Cache-Control:')))
      }
      expect(values).toEqual(['Cache-Control: public, max-age=31536000, immutable'])
    })
  })
})
