import { BUILDS, canAnalyzeBuild, type BuildRecord } from '@/data/starterBuilds'
import { BASE_PATH } from './basePath'
import type { ReferenceBuild } from './referenceBuild'

/** The ready-made builds the site ships a checked code for, lowest level first. */
export const ANALYZABLE_BUILDS = BUILDS.filter(canAnalyzeBuild).sort((a, b) => a.level - b.level)
export type AnalyzableBuild = (typeof ANALYZABLE_BUILDS)[number]

/** The reference id a listed build is stored under. */
export const catalogId = (build: Pick<BuildRecord, 'id'>): string => `catalog-${build.id}`

/** "Druid, Oracle", or the class alone before an ascendancy. */
export const buildClass = (b: Pick<BuildRecord, 'className' | 'ascendancy'>): string => [b.className, b.ascendancy].filter(Boolean).join(', ')

export const BUDGET_LABEL = { start: 'starter budget', mid: 'mid budget', high: 'high budget' } as const

/** Fetches a listed build's shipped code as a reference record. Stores nothing: the caller writes it once it is still wanted. */
export async function fetchCatalogReference(build: AnalyzableBuild): Promise<{ ok: true; reference: ReferenceBuild } | { ok: false; error: string }> {
  try {
    const res = await fetch(`${BASE_PATH}${build.pob.codePath}`)
    if (!res.ok) throw new Error(String(res.status))
    return {
      ok: true,
      reference: {
        schemaVersion: 1,
        id: catalogId(build),
        title: build.name,
        creator: null,
        guideUrl: build.pob.sourceUrl,
        source: 'catalog',
        patch: build.patch,
        pobCode: await res.text(),
        createdAt: new Date().toISOString(),
      },
    }
  } catch {
    return { ok: false, error: `Could not load ${build.name}. Check your connection and try again.` }
  }
}
