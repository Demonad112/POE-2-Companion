import type { MetadataRoute } from 'next'
import { SITE_ROUTES } from '@/lib/routes'
import { FARM_PUBLIC } from '@/lib/farmAvailability'
import { siteLastModified } from '@/lib/structuredData'

export const dynamic = 'force-static'

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://poe2-companion.demonad.workers.dev'

/** Farm's route stays out while it is on hold (`FARM_PUBLIC`). Every route shares the site's last update (`siteLastModified`): no page records its own edit date. */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = siteLastModified() ?? undefined
  return SITE_ROUTES.filter((route) => FARM_PUBLIC || route !== 'dashboard').map((route) => ({ url: `${siteUrl}${basePath}/${route ? `${route}/` : ''}`, ...(lastModified ? { lastModified } : {}) }))
}
