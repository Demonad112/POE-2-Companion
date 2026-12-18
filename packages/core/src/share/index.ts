import { baseClassOf } from '../health/class.js'
import type { Analysis } from '../analyze.js'
import { sharePreviewOf, type SharePreview } from './preview.js'

export * from './preview.js'

/** The share-card preview for an analysis: class, ascendancy, level and main skill; never the character name. */
export function sharePreview(a: Pick<Analysis, 'identity' | 'dps'>): SharePreview {
  return sharePreviewOf(a, (c) => {
    const base = baseClassOf(c)
    return base ? `${base[0]!.toUpperCase()}${base.slice(1)}` : null
  })
}
