import dataVersion from '../../../../packages/data/generated/version.json'
import { CHANGELOG } from '@/data/changelog'
import { FARM_PUBLIC } from '@/lib/farmAvailability'

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://poe2-companion.demonad.workers.dev'

/** The site's one-line description: the layout's meta description and the WebApplication block's. */
export const SITE_DESCRIPTION = FARM_PUBLIC
  ? 'Path of Exile 2 character analysis from a Path of Building code, plus an endgame checklist, Atlas planner and farming dashboard.'
  : 'Path of Exile 2 character analysis from a Path of Building code, plus an endgame checklist and Atlas planner.'

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

/**
 * The site's last significant update, as a `YYYY-MM-DD` day: the newer of the newest What's new entry (every app
 * change and data regeneration) and the shipped data's `extractedAt`. Not the build time, which would mark every page
 * changed on every deploy. Null when neither holds a date.
 */
export function siteLastModified(
  changelogDates: readonly string[] = CHANGELOG.map((e) => e.date),
  extractedAt: unknown = (dataVersion as { extractedAt?: unknown }).extractedAt,
): string | null {
  const days = [...changelogDates, typeof extractedAt === 'string' ? extractedAt : '']
    .filter((d) => ISO_DAY.test(d) && !Number.isNaN(Date.parse(d)))
    .sort()
  return days.at(-1) ?? null
}

/** The schema.org WebApplication block for the Home page: what the site is, free, in any browser. */
export function webApplicationJsonLd(description: string): Record<string, unknown> {
  const url = `${siteUrl}${basePath}/`
  const modified = siteLastModified()
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'PoE2 Endgame Companion',
    url,
    description,
    applicationCategory: 'GameApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript.',
    inLanguage: 'en',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    image: `${siteUrl}${basePath}/images/og-cover.jpg`,
    about: { '@type': 'VideoGame', name: 'Path of Exile 2' },
    ...(modified ? { dateModified: modified } : {}),
  }
}

/** JSON for an inline `application/ld+json` block. `<` is escaped so no string in it can close the script element. */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}
