import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { stripDevMatches } from '../scripts/userscript-build.mjs'

const source = readFileSync(fileURLToPath(new URL('../../../tools/userscript/poe2-companion.user.js', import.meta.url)), 'utf8')

describe('production userscript copy', () => {
  const built = stripDevMatches(source)

  it('drops the localhost and 127.0.0.1 @match lines', () => {
    expect(source).toMatch(/@match\s+http:\/\/localhost/)
    expect(built).not.toMatch(/@match\s+https?:\/\/(localhost|127\.0\.0\.1)/)
  })

  it('keeps poe.ninja, the live site and everything else', () => {
    expect(built).toContain('// @match        https://poe.ninja/poe2/profile/*')
    expect(built).toContain('// @match        https://poe2-companion.demonad.workers.dev/*')
    expect(source.split('\n').length - built.split('\n').length).toBe(2)
    expect(built).toContain('// ==/UserScript==')
  })
})
