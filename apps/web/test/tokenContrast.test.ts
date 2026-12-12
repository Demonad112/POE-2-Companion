import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(__dirname, '../src/app/tokens.css'), 'utf8')
const hex = (name: string) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))![1]
const lum = (h: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

describe('damage colours keep 3:1 on --surface', () => {
  // The validated floor (tokens.css). Anything that paints damage colours sits on --surface or darker: lightening --surface
  // or putting a lighter fill under a damage-colour card (see .lc-plate in surfaces.css) breaks it.
  for (const t of ['physical', 'fire', 'cold', 'lightning', 'chaos']) {
    it(t, () => expect(ratio(hex(`dmg-${t}`), hex('surface'))).toBeGreaterThanOrEqual(3))
  }
})
