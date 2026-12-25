import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import sitemap from '../src/app/sitemap'
import { siteLastModified } from '../src/lib/structuredData'
import { withoutHidden } from '../src/lib/pageAvailability'

const appDir = resolve(__dirname, '../src/app')

describe('sitemap', () => {
  const urls = sitemap().map((e) => e.url)

  it('uses absolute URLs with a trailing slash', () => {
    for (const url of urls) expect(url).toMatch(/^https?:\/\/[^/]+(\/[^/]+)*\/$/)
  })

  it('lists every page route in src/app that is not hidden', () => {
    const dirs = readdirSync(appDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(resolve(appDir, d.name, 'page.tsx')))
      .map((d) => d.name)
    // Hidden pages stay out: src/lib/pageAvailability.ts, and Farm while it is on hold.
    const routes = withoutHidden(dirs.map((name) => ({ href: `/${name}`, name }))).map((r) => r.name)
    for (const route of routes) expect(urls.some((u) => u.endsWith(`/${route}/`))).toBe(true)
    expect(urls).toHaveLength(routes.length + 1)
  })

  it('gives every route the site\'s last update as lastModified', () => {
    const day = siteLastModified()
    expect(day).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    for (const entry of sitemap()) expect(entry.lastModified).toBe(day)
  })
})
