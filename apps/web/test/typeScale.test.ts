import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { expect, it } from 'vitest'

/** DESIGN.md, Typography. A size that isn't here belongs in tokens.css first. */
const SCALE = new Set([13, 14, 16, 17, 18, 22, 26, 36, 52, 64, 76])
/** Sizes from before this test. Don't add to it. */
const OLDER = new Set(['card-view.css 24', 'card-view.css 28', 'overview-v2.css 24', 'damage.css 56'])

it('style files only use font sizes on the type scale', () => {
  const dir = resolve(__dirname, '../src/styles')
  const off = readdirSync(dir).flatMap((file) =>
    [...readFileSync(join(dir, file), 'utf8').matchAll(/font-size:\s*([\d.]+)px/g)]
      .map((m) => Number(m[1]))
      .filter((px) => !SCALE.has(px) && !OLDER.has(`${file} ${px}`))
      .map((px) => `${file} ${px}`),
  )
  expect(off).toEqual([])
})
