/**
 * About the data (/methodology/) took over the retired changelog page: every old section anchor and every
 * changelog entry is still there, and nothing links to the old address.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import Page from '@/app/methodology/page'
import { CHANGELOG } from '@/data/changelog'

const html = renderToStaticMarkup(<Page />)
const METHODOLOGY = readFileSync(fileURLToPath(new URL('../src/data/methodology.ts', import.meta.url)), 'utf8')
const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
const dates = (part: string) => [...part.matchAll(/<time dateTime="([^"]+)" class="font-mono text-sm/g)].map((m) => m[1])
const foldAt = html.indexOf('<details id="older-changes"')

describe('About the data', () => {
  it('keeps every section anchor the old pages had, each once', () => {
    // The Farm planner block was removed on 2026-12-29 (#237); nothing may link to it.
    expect(html).not.toMatch(/id="farm-planner"|Farm planner \(/)
    expect(METHODOLOGY).not.toMatch(/farm planner/i)
    const before = ['data-contract', 'character', 'grade', 'largest-hit', 'ehp', 'findings-ranking', 'labels', 'guides', 'pob-config', 'not-guessed', 'archive']
    const all = [...before, 'latest-changes', 'older-changes', 'data-status-h', ...CHANGELOG.map((e) => `changes-${e.date}`)]
    for (const id of new Set(all)) expect(ids.filter((x) => x === id), id).toHaveLength(1)
  })

  it('shows every changelog entry once, the older ones in a closed fold', () => {
    expect(dates(html)).toEqual(CHANGELOG.map((e) => e.date).sort().reverse())
    expect(foldAt).toBeGreaterThan(html.indexOf('id="archive"'))
    expect(html.slice(foldAt, html.indexOf('>', foldAt))).not.toContain('open')
    expect(dates(html.slice(foldAt)).length).toBeGreaterThan(0)
  })
})

describe('the retired changelog page', () => {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const gone = '/whats' + '-new'
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name)
      return statSync(path).isDirectory() ? files(path) : [path]
    })

  it('is linked from no source file', () => {
    const found = ['src', 'worker', 'public', 'e2e', 'test']
      .flatMap((d) => files(join(root, d)))
      .filter((f) => !f.endsWith('_redirects') && readFileSync(f, 'utf8').includes(gone))
    expect(found).toEqual([])
  })
})
