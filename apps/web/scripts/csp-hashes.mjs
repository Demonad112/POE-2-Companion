// WQA1-1: drop 'unsafe-inline' from script-src. Next inlines its flight payload per page and the layout inlines four
// bootstrap scripts, so after `next build` this hashes every inline <script> in out/**/*.html and appends the
// sha256 sources to script-src in out/_headers. Fails the build if a page has no scripts or the header is missing.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const out = resolve(import.meta.dirname, '..', 'out')

function* htmlFiles(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '_next') continue
    const p = join(dir, e.name)
    if (e.isDirectory()) yield* htmlFiles(p)
    else if (p.endsWith('.html')) yield p
  }
}

const hashes = new Set()
for (const file of htmlFiles(out)) {
  const html = readFileSync(file, 'utf8')
  let n = 0
  for (const m of html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
    n++
    hashes.add(`'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`)
  }
  if (n === 0) throw new Error(`csp-hashes: no inline scripts found in ${file}`)
}

const headersPath = join(out, '_headers')
const headers = readFileSync(headersPath, 'utf8')
// The directive may list hosts after 'self' (Cloudflare Web Analytics); hashes from an earlier run are replaced.
const re = /script-src 'self'[^;]*(?=;)/
const directive = re.exec(headers)?.[0]
if (!directive) throw new Error("csp-hashes: script-src 'self' not found in out/_headers")
const kept = directive.split(/\s+/).filter((t) => !t.startsWith("'sha256-"))
let next = headers.replace(re, [...kept, ...[...hashes].sort()].join(' '))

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
writeFileSync(headersPath, next)
console.log(`csp-hashes: ${hashes.size} inline script hashes written to out/_headers`)
