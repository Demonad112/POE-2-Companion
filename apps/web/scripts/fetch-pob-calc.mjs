/**
 * Put PoB2's browser calc engine (packages/pob-calc, released from this repo) into public/pob-calc/<release id>/ so the
 * static export serves it from the site's own origin (browsers start module workers only from the page's origin).
 *
 *   node scripts/fetch-pob-calc.mjs              download the release pinned in pob-calc.lock.json, verify, unpack
 *   node scripts/fetch-pob-calc.mjs --check      check the lock and its data pin (no network)
 *   node scripts/fetch-pob-calc.mjs --update <tag> [pinCommit]   pin <tag> (built from pinCommit, default the lock's):
 *     read its published .sha256 and write the lock. A pob-calc-vX.Y.Z-N tag is a release of this repo
 *     (.github/workflows/pob-calc-release.yml) and sets the lock's repo to it; a vX.Y.Z-N tag is a release of the
 *     engine's old home, Demonad112/disco-pob-calc.
 *   POB_CALC_LOCAL=<file.tar.gz> node scripts/fetch-pob-calc.mjs   unpack a local tarball instead (dev, e2e; build
 *     with NEXT_PUBLIC_POB_CALC_LOCAL=1 so the page uses it when no release is pinned)
 *
 * <release id> is the first 16 hex digits of the tarball's sha256 in the lock ('unpinned' without one), so the folder
 * changes whenever any file in it does and `immutable` caching is safe. Must match src/lib/pobEngineBrowser.ts.
 *
 * The lock pins the release by tag and sha256. Its pinCommit is the PoB2 commit the release was built from, and the
 * tarball's manifest.json and generated data must say the same, or the build fails. With no sha256 in the lock
 * (no release yet) or local override, the build goes on without the browser engine; the site then uses the
 * server engine if NEXT_PUBLIC_POB_ENGINE_BASE is set, else none.
 *
 * Downloads are cached in node_modules/.cache/pob-calc/. public/pob-calc/ is generated and gitignored.
 */

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'

const here = dirname(fileURLToPath(import.meta.url))
const webRoot = join(here, '..')
const repoRoot = join(webRoot, '..', '..')
const LOCK = join(webRoot, 'pob-calc.lock.json')
const DATA_VERSION = join(repoRoot, 'packages', 'data', 'generated', 'version.json')
const OUT_ROOT = join(webRoot, 'public', 'pob-calc')
const CACHE = join(repoRoot, 'node_modules', '.cache', 'pob-calc')

const lock = JSON.parse(readFileSync(LOCK, 'utf8'))
const tarName = (pin) => `pob-calc-${pin}.tar.gz`
export const releaseId = (sha) => (sha ? sha.slice(0, 16) : 'unpinned')
/** The repo whose GitHub Releases hold the engine: this repo since the engine moved into packages/pob-calc. */
export const THIS_REPO = 'Demonad112/POE-2-Companion'
export const LEGACY_REPO = 'Demonad112/disco-pob-calc'
/** The repo a release tag belongs to: pob-calc-vX.Y.Z-N is this repo's, vX.Y.Z-N disco-pob-calc's. */
export function repoForTag(tag) {
  if (/^pob-calc-v\d+\.\d+\.\d+-\d+$/.test(tag)) return THIS_REPO
  if (/^v\d+\.\d+\.\d+-\d+$/.test(tag)) return LEGACY_REPO
  return null
}
const releaseUrl = (repo, tag, file) => `https://github.com/${repo}/releases/download/${encodeURIComponent(tag)}/${file}`
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex')
const fail = (msg) => {
  console.error(`fetch-pob-calc: ${msg}`)
  process.exit(1)
}

function checkPin() {
  if (lock.repo !== THIS_REPO && lock.repo !== LEGACY_REPO) fail(`pob-calc.lock.json repo must be ${THIS_REPO} or ${LEGACY_REPO} (got "${lock.repo}")`)
  if (!/^[0-9a-f]{40}$/.test(lock.pinCommit ?? '')) fail(`pob-calc.lock.json pinCommit must be a 40-hex PoB2 commit (got "${lock.pinCommit}")`)
  if (!(lock.sha256 === null || /^[0-9a-f]{64}$/.test(lock.sha256))) fail(`pob-calc.lock.json sha256 must be null or 64 hex digits`)
}

function checkDataPin() {
  const { pobCommit } = JSON.parse(readFileSync(DATA_VERSION, 'utf8'))
  if (lock.pinCommit !== pobCommit) {
    fail(`pob-calc.lock.json pins PoB2 ${lock.pinCommit}, but packages/data/generated/version.json pins ${pobCommit ?? '(missing)'}. Pin the matching release with --update <tag> <data commit>, or use sha256: null without POB_CALC_LOCAL to ship without the browser calculator.`)
  }
}

/** Entries of an uncompressed ustar archive (regular files only). */
export function untar(buf) {
  const files = []
  let off = 0
  while (off + 512 <= buf.length) {
    const header = buf.subarray(off, off + 512)
    if (header.every((b) => b === 0)) break
    const str = (a, b) => header.subarray(a, b).toString('utf8').replace(/\0.*$/s, '')
    const name = (str(345, 500) ? `${str(345, 500)}/` : '') + str(0, 100)
    const size = parseInt(str(124, 136).trim() || '0', 8)
    const type = String.fromCharCode(header[156] || 48)
    off += 512
    if (type === '0' || type === '\0') files.push({ name: name.replace(/^\.\//, ''), data: buf.subarray(off, off + size) })
    off += Math.ceil(size / 512) * 512
  }
  return files
}

function unpack(tgz, pin) {
  const files = untar(gunzipSync(tgz))
  const manifest = files.find((f) => f.name === 'manifest.json')
  if (!manifest) fail('the tarball has no manifest.json')
  const m = JSON.parse(manifest.data.toString('utf8'))
  if (m.pinCommit !== pin) fail(`the tarball's manifest.json says PoB2 ${m.pinCommit}, the lock says ${pin}`)
  rmSync(OUT_ROOT, { recursive: true, force: true })
  const out = join(OUT_ROOT, releaseId(lock.sha256))
  for (const f of files) {
    const dest = normalize(join(out, f.name))
    if (!dest.startsWith(out + sep)) fail(`refusing a path outside the target: ${f.name}`)
    mkdirSync(dirname(dest), { recursive: true })
    writeFileSync(dest, f.data)
  }
  console.log(`fetch-pob-calc: PoB ${m.pobVersion} @ ${pin.slice(0, 7)} -> public/pob-calc/${releaseId(lock.sha256)}/ (${files.length} files)`)
}

async function get(url) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { redirect: 'follow' })
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
      return Buffer.from(await res.arrayBuffer())
    } catch (err) {
      if (i >= 4) throw new Error(`${url}: ${err.message}`)
      await new Promise((r) => setTimeout(r, i * 2000))
    }
  }
}

async function update(tag, pin = lock.pinCommit) {
  if (!tag) fail('--update needs a release tag, e.g. pob-calc-v0.26.0-1')
  const repo = repoForTag(tag)
  if (!repo) fail(`--update needs a pob-calc-vX.Y.Z-N tag of ${THIS_REPO} (or a legacy vX.Y.Z-N tag of ${LEGACY_REPO}), got "${tag}"`)
  if (!/^[0-9a-f]{40}$/.test(pin ?? '')) fail(`--update needs a 40-hex PoB2 commit (got "${pin}")`)
  const name = tarName(pin)
  const line = (await get(releaseUrl(repo, tag, `${name}.sha256`))).toString('utf8').trim()
  const [hash, file] = line.split(/\s+/)
  if (!/^[0-9a-f]{64}$/.test(hash ?? '') || file !== name) fail(`release ${tag} has no ${name}.sha256 for PoB2 ${pin.slice(0, 7)} (got "${line}")`)
  const next = { ...lock, repo, tag, pinCommit: pin, sha256: hash }
  writeFileSync(LOCK, JSON.stringify(next, null, 2) + '\n')
  console.log(`fetch-pob-calc: pinned ${tag} (${hash})`)
}

async function main() {
  const args = process.argv.slice(2)
  if (args[0] === '--update') return update(args[1], args[2])
  checkPin()
  const local = process.env.POB_CALC_LOCAL
  if (lock.sha256 || local) checkDataPin()
  if (args[0] === '--check') return console.log(`fetch-pob-calc: lock is valid (PoB2 ${lock.pinCommit.slice(0, 7)})`)

  if (local) return unpack(readFileSync(local), lock.pinCommit)

  if (!lock.sha256) {
    rmSync(OUT_ROOT, { recursive: true, force: true })
    console.log(`fetch-pob-calc: no release pinned yet (pob-calc.lock.json sha256 is null); building without the browser engine`)
    return
  }
  const name = tarName(lock.pinCommit)
  const cached = join(CACHE, `${lock.sha256}.tar.gz`)
  let tgz = existsSync(cached) ? readFileSync(cached) : null
  if (!tgz || sha256(tgz) !== lock.sha256) {
    tgz = await get(releaseUrl(lock.repo, lock.tag, name))
    const got = sha256(tgz)
    if (got !== lock.sha256) fail(`${name} from ${lock.tag} has sha256 ${got}, the lock says ${lock.sha256}`)
    mkdirSync(CACHE, { recursive: true })
    writeFileSync(cached, tgz)
  }
  unpack(tgz, lock.pinCommit)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => fail(err.message))
}
