import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from './fixtures'

// Batch 1: unfinished content is hidden, not labelled. This reads the built HTML, so closed panels and tooltips count too.

const OUT = fileURLToPath(new URL('../out', import.meta.url))
const BANNED = /unverified|conflicting sources|on hold|\bpaused\b|filled after a live run/gi

test('no built page says unverified, on hold or paused outside What’s new', ({ isMobile }) => {
  test.skip(isMobile, 'reads files, so one project is enough')
  const pages = readdirSync(OUT, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.html'))
    .map((f) => relative(OUT, join(OUT, f)))
    .filter((f) => !f.startsWith('whats-new'))
  expect(pages).toEqual(expect.arrayContaining(['index.html', 'checklist/index.html', 'atlas/index.html']))
  const found = pages.flatMap((f) => {
    // Scripts and styles aren't text a player reads.
    const html = readFileSync(join(OUT, f), 'utf8').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '')
    return [...html.matchAll(BANNED)].map((m) => `${f}: …${html.slice(Math.max(0, m.index - 60), m.index + 60)}…`)
  })
  expect(found).toEqual([])
})
