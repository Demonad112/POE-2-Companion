'use client'

import { ATLAS_POINT_SOURCES } from '@/data/atlasPoints'
import { Detail, ProOnly } from '@/components/shared/Detail'

/** Where the 1.0 core Atlas points come from, in the reader's Basic/Pro mode (Checklist and Atlas). */
export function AtlasPointsCard() {
  return (
    <section aria-labelledby="atlas-points-title" data-atlas-points="" className="card p-4">
      <h2 id="atlas-points-title" className="text-sm font-semibold text-ink">
        Where your Atlas points come from
      </h2>
      <p className="mt-1 text-sm text-ink-dim">
        <Detail text={ATLAS_POINT_SOURCES} />
      </p>
      <ProOnly>
        <p className="mt-2 text-xs text-ink-mute">
          Sources: GGG 1.0.0b Hotfix 2 notes (pathofexile2.com) for repeat Arbiter points; Output Lag&apos;s 1.0 Atlas guide (Dec 16) for the 75-point count and per-source numbers.
        </p>
      </ProOnly>
    </section>
  )
}
