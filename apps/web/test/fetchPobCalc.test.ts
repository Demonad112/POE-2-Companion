import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const previousPin = 'e149e23ace8f0af29a50b385d0703c28b3b74701'
const dataPin = '60e8e7c4b761f12421c6b883e17cf6fa7a94ab65'
let root: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'fetch-pob-calc-'))
  mkdirSync(join(root, 'apps/web/scripts'), { recursive: true })
  mkdirSync(join(root, 'packages/data/generated'), { recursive: true })
  copyFileSync(resolve(__dirname, '../scripts/fetch-pob-calc.mjs'), join(root, 'apps/web/scripts/fetch-pob-calc.mjs'))
  writeFileSync(join(root, 'packages/data/generated/version.json'), JSON.stringify({ pobCommit: dataPin }))
})

afterEach(() => rmSync(root, { recursive: true, force: true }))

function archive(pinCommit: string) {
  const manifest = Buffer.from(JSON.stringify({ pinCommit, pobVersion: '0.28.1' }))
  const tar = Buffer.alloc(2048)
  tar.write('manifest.json')
  tar.write(manifest.length.toString(8).padStart(11, '0') + '\0', 124)
  tar.write('0', 156)
  manifest.copy(tar, 512)
  return gzipSync(tar)
}

function cachedArchive(pinCommit: string) {
  const bytes = archive(pinCommit)
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  const cache = join(root, 'node_modules/.cache/pob-calc')
  mkdirSync(cache, { recursive: true })
  writeFileSync(join(cache, `${sha256}.tar.gz`), bytes)
  return sha256
}

function run(pinCommit: string, sha256: string | null, local?: string) {
  writeFileSync(join(root, 'apps/web/pob-calc.lock.json'), JSON.stringify({
    repo: 'Demonad112/POE-2-Companion', tag: 'pob-calc-v0.28.1-1', pinCommit, sha256,
  }))
  return spawnSync(process.execPath, [join(root, 'apps/web/scripts/fetch-pob-calc.mjs')], {
    encoding: 'utf8',
    env: { ...process.env, POB_CALC_LOCAL: local ?? '' },
    timeout: 5000,
  })
}

describe('the browser calculator prebuild', () => {
  it('rejects the enabled lock/data mismatch from f22259b8 even if the archive matches the lock', () => {
    const result = run(previousPin, cachedArchive(previousPin))
    expect(result.status).toBe(1)
    expect(result.stderr).toContain(previousPin)
    expect(result.stderr).toContain(dataPin)
    expect(result.stderr).toContain('--update')
  })

  it('unpacks an artifact when the manifest, lock and data agree', () => {
    const hash = cachedArchive(dataPin)
    expect(run(dataPin, hash).status).toBe(0)
    const manifest = join(root, 'apps/web/public/pob-calc', hash.slice(0, 16), 'manifest.json')
    expect(JSON.parse(readFileSync(manifest, 'utf8')).pinCommit).toBe(dataPin)
  })

  it('rejects a mismatched manifest even when the lock and data match', () => {
    const result = run(dataPin, cachedArchive(previousPin))
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('manifest.json')
    expect(result.stderr).toContain(previousPin)
    expect(result.stderr).toContain(dataPin)
  })

  it('allows a deliberately disabled build without requiring matching pins', () => {
    const result = run(previousPin, null)
    expect(result.status).toBe(0)
    expect(result.stdout).toContain('building without the browser engine')
  })

  it('requires a local override to match the build data even with no release pinned', () => {
    const local = join(root, 'local.tar.gz')
    writeFileSync(local, archive(previousPin))
    expect(run(previousPin, null, local).status).toBe(1)
    expect(run(dataPin, null, local).stderr).toContain('manifest.json')

    writeFileSync(local, archive(dataPin))
    expect(run(dataPin, null, local).status).toBe(0)
  })
})
