import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { riskWidth, sharedRisk } from '../src/components/Headroom'

const css = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

describe('Character tabs, one style (CHAR-19)', () => {
  it.each(['defence', 'gear', 'relic', 'damage', 'constellation'])('%s.css has no monospace figures or capitals', (name) => {
    const text = css(`styles/${name}.css`)
    expect(text).not.toMatch(/--font-(label|mono)\b/)
    expect(text).not.toMatch(/text-transform:\s*uppercase/)
  })
})

describe('text halo (CHAR-22)', () => {
  it('is off on solid panels', () => {
    const rule = /\[data-surface='data'\] \{([^}]*)\}/.exec(css('app/globals.css'))
    expect(rule?.[1]).toMatch(/text-shadow: none/)
  })
})

describe('waystone risk (CHAR-17)', () => {
  it('draws nothing at zero and a sliver just above it', () => {
    expect([0, 1, 40].map(riskWidth)).toEqual(['0%', '2%', '40%'])
  })
  it('says a risk once only when every tier has the same one', () => {
    expect(sharedRisk([{ risk: 0, band: 'low' }, { risk: 0, band: 'low' }])).toEqual({ risk: 0, band: 'low' })
    expect(sharedRisk([{ risk: 0, band: 'low' }, { risk: 5, band: 'some' }])).toBeNull()
    expect(sharedRisk([])).toBeNull()
  })
})

describe('corner radius', () => {
  // Tailwind's bare `rounded` is a literal 4px and skips the DESIGN.md radius tokens.
  it('always names a step of the radius scale', () => {
    const src = new URL('../src/', import.meta.url)
    const bare = readdirSync(src, { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.tsx'))
      .filter((f) => /["'` ]rounded(?=["'` ])/.test(readFileSync(new URL(f, src), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')))
    expect(bare).toEqual([])
  })
})
