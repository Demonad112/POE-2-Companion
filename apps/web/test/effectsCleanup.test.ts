import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/** Phase F (F1, F2): loading placeholders stay still and nothing carries a colour glow (DESIGN.md Don'ts). */
const src = resolve(__dirname, '../src')

function files(dir: string, ext: RegExp): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name)
    return e.isDirectory() ? files(p, ext) : ext.test(e.name) ? [p] : []
  })
}

const css = files(src, /\.css$/).map((p) => ({ p, text: readFileSync(p, 'utf8') }))
const tsx = files(src, /\.tsx?$/).map((p) => ({ p, text: readFileSync(p, 'utf8') }))

/** Every declaration of a property, with the file it sits in. */
function decls(prop: string) {
  const re = new RegExp(`(?:^|[;{\\s])${prop}:\\s*([^;}]+)`, 'g')
  return css.flatMap(({ p, text }) => [...text.matchAll(re)].map((m) => ({ p, value: m[1].trim() })))
}

/** Rule bodies whose selector matches, across all site CSS. */
function rules(selector: RegExp) {
  return css.flatMap(({ text }) =>
    [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => selector.test(m[1])).map((m) => m[2]),
  )
}

describe('F1: loading placeholders stay still', () => {
  it('drops the shimmer keyframes and Tailwind pulse', () => {
    expect(css.filter(({ text }) => /@keyframes\s+shimmer\b/.test(text)).map((f) => f.p)).toEqual([])
    expect(tsx.filter(({ text }) => /\banimate-pulse\b/.test(text)).map((f) => f.p)).toEqual([])
  })

  it('gives .skeleton no animation', () => {
    for (const body of rules(/\.skeleton\b/)) expect(body).not.toMatch(/animation\s*:/)
  })
})

describe('F2: no colour glow on text or ornaments', () => {
  // Allowed: none, the halo token, the 0 1px 2px #000 legibility shadow, and the dark page-colour halo.
  const allowed = /^(none|var\(--halo\)|0 1px 2px #000|0 0 \d+px var\(--page\)(, 0 0 \d+px var\(--page\))*)$/

  it('keeps every text-shadow to legibility shadows', () => {
    expect(decls('text-shadow').filter((d) => !allowed.test(d.value))).toEqual([])
  })

  it('keeps the motto to the legibility shadow', () => {
    for (const body of rules(/\.hero-motto\b/)) {
      const m = /text-shadow:\s*([^;]+)/.exec(body)
      if (m) expect(m[1].trim()).toBe('0 1px 2px #000')
    }
  })

  it('fills the thread diamond on hover without a glow', () => {
    for (const body of rules(/\.thread-diamond\b/)) expect(body).not.toMatch(/box-shadow/)
  })
})
