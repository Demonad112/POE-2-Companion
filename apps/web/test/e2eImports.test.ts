import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { expect, it } from 'vitest'

const e2e = resolve(__dirname, '../e2e')
const src = resolve(__dirname, '../src')

function fileOf(from: string, spec: string): string | null {
  const base = spec.startsWith('@/') ? join(src, spec.slice(2)) : spec.startsWith('.') ? resolve(dirname(from), spec) : null
  return base && ([`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')].find((p) => existsSync(p)) ?? null)
}

/** The import chain from `file` to `@poe2/core`, type-only imports aside. */
function chainToCore(file: string, seen: Set<string>): string[] | null {
  if (seen.has(file)) return null
  seen.add(file)
  for (const [, spec] of readFileSync(file, 'utf8').matchAll(/^(?:import|export)\s+(?!type\b)[^'"]*from\s+['"]([^'"]+)['"]/gm)) {
    if (spec === '@poe2/core') return [file, spec]
    const next = fileOf(file, spec!)
    const chain = next && chainToCore(next, seen)
    if (chain) return [file, ...chain]
  }
  return null
}

// Playwright compiles a statically imported core to CommonJS and caches it, which breaks `import('@poe2/core')` in sheet.spec.ts.
it('no e2e spec imports core at the top, directly or through src', () => {
  const chains = readdirSync(e2e)
    .filter((f) => f.endsWith('.ts'))
    .flatMap((f) => chainToCore(join(e2e, f), new Set())?.join(' > ') ?? [])
  expect(chains).toEqual([])
})
