import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { expect, test } from './fixtures'

// Batch 1: unfinished content is hidden, not labelled. This reads the built HTML, so closed panels and tooltips count too.

const OUT = join(__dirname, '../out')
const BANNED = /unverified|conflicting sources|on hold|\bpaused\b|filled after a live run/gi

test('no built page says unverified, on hold or paused outside the changelog', ({ isMobile }) => {
  test.skip(isMobile, 'reads files, so one project is enough')
  const pages = readdirSync(OUT, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.html'))
    .map((f) => relative(OUT, join(OUT, f)))
  expect(pages).toEqual(expect.arrayContaining(['index.html', 'checklist/index.html', 'atlas/index.html']))
  const found = pages.flatMap((f) => {
    // Scripts and styles aren't text a player reads. Changelog entries (their lists nest only <ul>) stay as written.
    const html = readFileSync(join(OUT, f), 'utf8')
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '')
      .replace(/<ol data-changelog\b[\s\S]*?<\/ol>/g, '')
    return [...html.matchAll(BANNED)].map((m) => `${f}: …${html.slice(Math.max(0, m.index - 60), m.index + 60)}…`)
  })
  expect(found).toEqual([])
})
