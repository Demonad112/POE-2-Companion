// WQA1-1: inline scripts run by hash only. Next inlines its flight payload per page and the layout inlines five
// bootstrap scripts, so after `next build` this gives each out/**/*.html a <meta> CSP listing the sha256 of its own
// inline scripts. The hashes are not in _headers because Cloudflare ignores any line there over 2,000 characters,
// which would drop the whole policy. A browser enforces the header and the <meta> together, so the header's
// 'unsafe-inline' lets nothing through that the <meta> does not. Fails the build if a page has no inline scripts or no
// <meta charset>, if the header is not as expected, or if any _headers line is over the limit.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

/** https://developers.cloudflare.com/workers/static-assets/headers/ */
const MAX_HEADER_LINE = 2000

// The argument is for test/cspHashes.test.ts.
const out = resolve(process.argv[2] ?? join(import.meta.dirname, '..', 'out'))

function* htmlFiles(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '_next') continue
    const p = join(dir, e.name)
    if (e.isDirectory()) yield* htmlFiles(p)
    else if (p.endsWith('.html')) yield p
  }
}

const headersPath = join(out, '_headers')
let next = readFileSync(headersPath, 'utf8')
// The directive may list hosts after 'self' (Cloudflare Web Analytics); each page's <meta> takes the same ones.
const directive = /script-src 'self'[^;]*(?=;)/.exec(next)?.[0]
if (!directive) throw new Error("csp-hashes: script-src 'self' not found in out/_headers")
const sources = directive.split(/\s+/)
// A hash or nonce in the header would switch its 'unsafe-inline' off and block every page's scripts.
if (!sources.includes("'unsafe-inline'") || sources.some((t) => /^'(sha\d+|nonce)-/.test(t))) {
  throw new Error("csp-hashes: the _headers script-src needs 'unsafe-inline' and no hash or nonce")
}
const pageSources = sources.filter((t) => t !== "'unsafe-inline'")

const CHARSET = /<meta charset="utf-8"\s*\/?>/i
const EARLIER = /<meta http-equiv="Content-Security-Policy" content="[^"]*"\/>/g
let pages = 0
for (const file of htmlFiles(out)) {
  const html = readFileSync(file, 'utf8').replace(EARLIER, '')
  const hashes = new Set()
  for (const m of html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
    hashes.add(`'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`)
  }
  // A hand-written page with no script at all (public/offline/index.html) runs nothing: script-src 'none'.
  const scriptless = !/<script\b/i.test(html)
  if (hashes.size === 0 && !scriptless) throw new Error(`csp-hashes: no inline scripts found in ${file}`)
  // The policy must come before the first script, and after the charset, which has to stay in the first 1024 bytes.
  const charset = CHARSET.exec(html)
  if (!charset || html.slice(0, charset.index).includes('<script')) {
    throw new Error(`csp-hashes: no <meta charset> before the scripts in ${file}`)
  }
  const at = charset.index + charset[0].length
  const policy = scriptless ? "script-src 'none'" : [...pageSources, ...hashes].join(' ')
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}"/>`
  writeFileSync(file, html.slice(0, at) + meta + html.slice(at))
  pages++
}

/** Adds `base`'s origin to connect-src. `name` is the env var it came from, for the error message. */
function allowOrigin(name, base, label) {
  const origin = new URL(base).origin
  if (!/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$)/.test(origin)) throw new Error(`csp-hashes: ${name} must be https (or localhost), got ${origin}`)
  const connect = /connect-src 'self'[^;]*(?=;)/
  const current = connect.exec(next)?.[0]
  if (!current) throw new Error("csp-hashes: connect-src 'self' not found in out/_headers")
  if (!current.split(/\s+/).includes(origin)) next = next.replace(connect, `${current} ${origin}`)
  console.log(`csp-hashes: ${label} ${origin} added to connect-src`)
}

// Services deployed separately get their origin from the same build-time env var the app reads, rather than a host
// hard-coded in public/_headers. A relative base (`/`) is this origin, already covered by 'self'.
const absolute = (v) => {
  const s = (v || '').trim()
  return /^https?:\/\//.test(s) ? s : ''
}
// The PoB engine (src/lib/usePobEngine.ts).
const engineBase = absolute(process.env.NEXT_PUBLIC_POB_ENGINE_BASE)
if (engineBase) allowOrigin('NEXT_PUBLIC_POB_ENGINE_BASE', engineBase, 'PoB engine')
// Short share links (worker/shares.ts).
const shareBase = absolute(process.env.NEXT_PUBLIC_SHARE_API_BASE)
if (shareBase) allowOrigin('NEXT_PUBLIC_SHARE_API_BASE', shareBase, 'share API')
// The poe.ninja / build-site proxy (src/lib/proxy.ts). Unset by default, so imports that need it are off.
const proxyBase = absolute(process.env.NEXT_PUBLIC_NINJA_PROXY_BASE)
if (proxyBase) allowOrigin('NEXT_PUBLIC_NINJA_PROXY_BASE', proxyBase, 'import proxy')

const long = next.split('\n').find((l) => l.length > MAX_HEADER_LINE)
if (long) throw new Error(`csp-hashes: a _headers line is ${long.length} characters, over Cloudflare's ${MAX_HEADER_LINE}: ${long.slice(0, 80)}`)
writeFileSync(headersPath, next)
console.log(`csp-hashes: inline script hashes written to ${pages} pages`)
