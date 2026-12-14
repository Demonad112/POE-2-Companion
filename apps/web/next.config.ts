import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { NextConfig } from 'next'

/**
 * Static export, deployed as Cloudflare Workers static assets (wrangler.jsonc).
 *
 * `basePath` is applied only under GitHub Actions, so it is empty locally and on
 * Cloudflare (served from the domain root). It is DERIVED from
 * `GITHUB_REPOSITORY` rather than written out: both projects this repo merges
 * hardcoded their own repo name here, and this one's name is long enough that
 * renaming it is plausible. Deriving it means a rename needs no code change,
 * and a wrong value can never silently ship — the assets simply resolve
 * against whatever repository actually built them.
 *
 * `NEXT_PUBLIC_BASE_PATH` is re-exported because Next only inlines
 * `process.env` into client bundles for `NEXT_PUBLIC_`-prefixed names. A
 * client component reading `GITHUB_ACTIONS` directly gets `undefined` and
 * builds root-relative URLs that 404 in production.
 *
 * There are no Next API routes by design: a static export has nothing to run them.
 * The one server piece, short share links, is a separate Worker (worker/) that
 * Cloudflare runs only for paths with no matching file. The poe.ninja fetch goes through a proxy instead, because
 * poe.ninja sends no CORS headers and 405s preflight — a browser cannot call
 * it directly.
 */
// `ROOT_BASE_PATH=1` forces an empty basePath under Actions (the Lighthouse job serves the export from its root). A
// step cannot blank `GITHUB_ACTIONS` itself: Actions ignores overrides of its default `GITHUB_*` variables.
const isCI = process.env.GITHUB_ACTIONS === 'true' && process.env.ROOT_BASE_PATH !== '1'
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? ''
const basePath = isCI && repo ? `/${repo}` : ''

/**
 * A fingerprint of every data file the site ships.
 *
 * The service worker keys its caches on this, so a deploy that regenerates any
 * of them installs a new worker and drops the old copies. With a hand-set
 * version, returning visitors kept stale data until someone remembered to bump
 * it. The same value is the `?v=` on every data URL, which _headers serves as
 * immutable for a year.
 *
 * It hashes public/*.json as shipped rather than a list of sources, so a new
 * file or one built from code (trade-map.json) cannot be left out. predev and
 * prebuild run scripts/sync-data.mjs first, so the copies are there.
 */
const dataVersion = (() => {
  const hash = createHash('sha1')
  const dir = join(__dirname, 'public')
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    hash.update(file).update(readFileSync(join(dir, file)))
  }
  return hash.digest('hex').slice(0, 12)
})()

/**
 * Identifies this build, so the service worker can key the app-shell cache on
 * it. Without this, a code-only deploy kept the old shell cache name and an
 * offline visitor could get old HTML pointing at chunks that no longer exist.
 * The commit SHA on Workers Builds, Pages and Actions; the build time anywhere else.
 */
const buildId = (
  process.env.WORKERS_CI_COMMIT_SHA ??
  process.env.CF_PAGES_COMMIT_SHA ??
  process.env.GITHUB_SHA ??
  String(Date.now())
).slice(0, 12)

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  basePath,
  assetPrefix: basePath || undefined,
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_DATA_VERSION: dataVersion, NEXT_PUBLIC_BUILD_ID: buildId },
}

export default nextConfig
