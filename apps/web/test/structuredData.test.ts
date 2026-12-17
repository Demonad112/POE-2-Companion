import { describe, expect, it } from 'vitest'
import dataVersion from '../../../packages/data/generated/version.json'
import { CHANGELOG } from '../src/data/changelog'
import { SITE_DESCRIPTION, jsonLdScript, siteLastModified, webApplicationJsonLd } from '../src/lib/structuredData'

describe('siteLastModified', () => {
  it('is the newer of the newest changelog date and the data extraction date', () => {
    expect(siteLastModified(['2026-11-06', '2026-12-09'], '2026-12-14')).toBe('2026-12-14')
    expect(siteLastModified(['2026-12-20', '2026-12-09'], '2026-12-14')).toBe('2026-12-20')
  })

  it('skips anything that is not a real YYYY-MM-DD day, and is null with none', () => {
    expect(siteLastModified(['soon', '2026-13-40', '2026-12-01'], 20261214)).toBe('2026-12-01')
    expect(siteLastModified([], null)).toBeNull()
  })

  it('reads the shipped changelog and version.json by default', () => {
    const newest = [...CHANGELOG.map((e) => e.date), dataVersion.extractedAt].sort().at(-1)
    expect(siteLastModified()).toBe(newest)
  })
})

describe('webApplicationJsonLd', () => {
  const ld = webApplicationJsonLd(SITE_DESCRIPTION)

  it('describes a free WebApplication at the absolute site root', () => {
    expect(ld['@context']).toBe('https://schema.org')
    expect(ld['@type']).toBe('WebApplication')
    expect(ld.url).toMatch(/^https:\/\/[^/]+(\/[^/]+)*\/$/)
    expect(ld.image).toMatch(/^https:\/\/.+\/images\/og-cover\.jpg$/)
    expect(ld.description).toBe(SITE_DESCRIPTION)
    expect(ld.isAccessibleForFree).toBe(true)
    expect(ld.offers).toEqual({ '@type': 'Offer', price: '0', priceCurrency: 'USD' })
    expect(ld.dateModified).toBe(siteLastModified())
  })
})

describe('jsonLdScript', () => {
  it('escapes < so a string cannot close the script element, and stays valid JSON', () => {
    const out = jsonLdScript({ name: '</script><script>alert(1)</script>' })
    expect(out).not.toContain('<')
    expect(JSON.parse(out)).toEqual({ name: '</script><script>alert(1)</script>' })
  })
})
