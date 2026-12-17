import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// The service worker is a static file outside the build, so its list of cache-first data files is written out by hand.
// A file missing from it is refetched on every visit and isn't there offline. Keep it equal to what the build ships.

const path = (rel: string) => fileURLToPath(new URL(rel, import.meta.url))
const shipped = JSON.parse(readFileSync(path('../scripts/data-files.json'), 'utf8')) as { copied: string[]; built: string[] }
const shippedSet = [...shipped.copied, ...shipped.built].sort()

function swDataFiles(): string[] {
  const sw = readFileSync(path('../public/sw.js'), 'utf8')
  const block = sw.match(/const DATA_FILES = \[([\s\S]*?)\]/)?.[1]
  if (!block) throw new Error('DATA_FILES not found in public/sw.js')
  return [...block.matchAll(/'\/([^']+)'/g)].map((m) => m[1]).sort()
}

describe('sw.js DATA_FILES', () => {
  it('equals the data files the build ships', () => {
    expect(swDataFiles()).toEqual(shippedSet)
  })

  it('covers every JSON file in public/ (the set next.config.ts fingerprints)', () => {
    // Before sync-data runs only the tracked copies are there; after it, all of them. Either way none may be missing.
    const inPublic = readdirSync(path('../public')).filter((f) => f.endsWith('.json'))
    expect(inPublic.length).toBeGreaterThan(0)
    for (const file of inPublic) expect(swDataFiles(), file).toContain(file)
  })
})
