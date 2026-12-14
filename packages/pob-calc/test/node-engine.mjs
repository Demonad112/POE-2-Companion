// Boot dist/engine.mjs in Node with vendor/pob2 and lua/ mounted straight from the repo (NODEFS), no packing.
import { fileURLToPath } from 'node:url'
import { readFileSync, realpathSync } from 'node:fs'
import { LUA_DIR, VENDOR_DIR, wrapEngine } from '../web/engine-core.mjs'

export const ROOT = fileURLToPath(new URL('..', import.meta.url))

/** The PoB2 commit vendor/pob2 holds: the repo's vendor/pob2/PIN.json (written by `npm run pob2:sync`). */
export function pinCommit() {
  try {
    return JSON.parse(readFileSync(ROOT + 'vendor/pob2/PIN.json', 'utf8')).commit ?? null
  } catch {
    return null
  }
}

export async function bootNodeEngine({ quiet = true, dist = ROOT + 'dist/' } = {}) {
  const { default: createPobEngine } = await import(dist + 'engine.mjs')
  const stderr = []
  const Module = await createPobEngine({
    print: (s) => stderr.push(s),
    printErr: (s) => (quiet ? stderr.push(s) : console.error(s)),
  })
  const { FS } = Module
  FS.mkdirTree('/pob/vendor')
  FS.mkdirTree('/pob/lua')
  // vendor/pob2 is a symlink to the repo's vendor/pob2; NODEFS needs the real directory as its root.
  FS.mount(Module.NODEFS ?? FS.filesystems.NODEFS, { root: realpathSync(ROOT + 'vendor/pob2') }, VENDOR_DIR)
  FS.mount(Module.NODEFS ?? FS.filesystems.NODEFS, { root: ROOT + 'lua' }, LUA_DIR)
  return { engine: wrapEngine(Module), stderr }
}

// Boot from dist/ exactly as the browser does: manifest.json, gunzip the core pack (+ the given tree packs) into
// MEMFS. No NODEFS, so this proves the shipped bytes alone are enough.
export async function bootDistEngine({ trees = null, dist = ROOT + 'dist/' } = {}) {
  const { gunzip, readPack, installPack } = await import('../web/pack.mjs')
  const manifest = JSON.parse(readFileSync(dist + 'manifest.json', 'utf8'))
  const { default: createPobEngine } = await import(dist + manifest.engine.js)
  const stderr = []
  const Module = await createPobEngine({ print: (s) => stderr.push(s), printErr: (s) => stderr.push(s) })
  const timings = {}
  let t = performance.now()
  const install = async (file) => installPack(Module.FS, '/pob', readPack(await gunzip(readFileSync(dist + file))))
  await install(manifest.core.file)
  // PoB builds its default (latest) tree at start (as pob-worker.js does), then the build's own trees.
  for (const v of new Set([manifest.latestTree, ...(trees ?? [])])) await install(manifest.trees[v].file)
  timings.unpackMs = performance.now() - t
  return { engine: wrapEngine(Module), stderr, manifest, timings }
}
