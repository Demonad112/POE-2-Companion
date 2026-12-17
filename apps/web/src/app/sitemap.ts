import type { MetadataRoute } from 'next'
import { siteLastModified } from '@/lib/structuredData'

export const dynamic = 'force-static'

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://poe2-companion.demonad.workers.dev'

const ROUTES = ['', 'start', 'campaign', 'builds', 'checklist', 'atlas', 'dashboard', 'character', 'methodology', 'trade', 'whats-new']

/** Every route shares the site's last update (`siteLastModified`): no page records its own edit date. */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = siteLastModified() ?? undefined
  return ROUTES.map((route) => ({ url: `${siteUrl}${basePath}/${route ? `${route}/` : ''}`, ...(lastModified ? { lastModified } : {}) }))
}
