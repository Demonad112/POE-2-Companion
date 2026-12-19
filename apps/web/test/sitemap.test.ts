import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import sitemap from '../src/app/sitemap'
import { siteLastModified } from '../src/lib/structuredData'
import { FARM_PUBLIC } from '../src/lib/farmAvailability'

const appDir = resolve(__dirname, '../src/app')

describe('sitemap', () => {
  const urls = sitemap().map((e) => e.url)

  it('uses absolute URLs with a trailing slash', () => {
    for (const url of urls) expect(url).toMatch(/^https?:\/\/[^/]+(\/[^/]+)*\/$/)
  })

  it('lists every page route in src/app', () => {
    const routes = readdirSync(appDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(resolve(appDir, d.name, 'page.tsx')))
      .map((d) => d.name)
      // Farm's route is left out while it is on hold (src/lib/farmAvailability.ts).
      .filter((r) => FARM_PUBLIC || r !== 'dashboard')
    for (const route of routes) expect(urls.some((u) => u.endsWith(`/${route}/`))).toBe(true)
    expect(urls).toHaveLength(routes.length + 1)
  })

  it('gives every route the site\'s last update as lastModified', () => {
    const day = siteLastModified()
    expect(day).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    for (const entry of sitemap()) expect(entry.lastModified).toBe(day)
  })
})
