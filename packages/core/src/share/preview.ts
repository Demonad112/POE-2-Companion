/**
 * What a shared character link shows in a Discord or Reddit card (F11): base class, ascendancy, level and main skill.
 * Never the character name (a PoB code has none, and a poe.ninja character's name is theirs to publish, not ours).
 *
 * Pure and import-free so the Cloudflare Worker can import it by its own subpath (`@poe2/core/share-preview`) without
 * pulling in the analysis engine. The web app builds a `SharePreview` from the analysis; the Worker validates what the
 * client sent with `sanitizeSharePreview`, so it never stores or renders more than these four fields.
 */

export interface SharePreview {
  /** Base class, e.g. "Mercenary". Null when the ascendancy maps to no known class. */
  cls: string | null
  /** Ascendancy, e.g. "Deadeye". */
  asc: string | null
  /** Character level, 1..100. */
  level: number | null
  /** The main skill's name. */
  skill: string | null
}

export const PREVIEW_TEXT_MAX = 48
/** Letters (any script), digits, space and the punctuation PoE class and skill names use. Nothing else gets through. */
const TEXT_RE = /^[\p{L}\p{N} '’:,.\-+()]+$/u

const text = (v: unknown): string | null => {
  if (typeof v !== 'string') return null
  const t = v.replace(/\s+/g, ' ').trim()
  return t && t.length <= PREVIEW_TEXT_MAX && TEXT_RE.test(t) ? t : null
}

/** The analysis fields a preview is built from (a subset of `Analysis`, so callers pass the whole analysis). */
export interface PreviewSource {
  identity: { className: string | null; level: number | null }
  dps: { primary: { name: string } | null; mainSkill?: { exportMain: string } | null }
}

/**
 * `baseOf` maps an ascendancy name to its base class (core's `baseClassOf`); it is a parameter so this module stays
 * import-free. The character name is not read.
 */
export function sharePreviewOf(a: PreviewSource, baseOf: (className: string | null) => string | null): SharePreview {
  const className = a.identity.className
  const base = baseOf(className)
  const asc = className && className.toLowerCase() !== base?.toLowerCase() ? className : null
  return sanitizeSharePreview({
    cls: base ?? (asc ? null : className),
    asc,
    level: a.identity.level,
    skill: a.dps.primary?.name ?? a.dps.mainSkill?.exportMain ?? null,
  })
}

/** Exactly the four fields, each checked; anything else is dropped. Never throws. */
export function sanitizeSharePreview(input: unknown): SharePreview {
  const o = input && typeof input === 'object' && !Array.isArray(input) ? (input as Record<string, unknown>) : {}
  const level = typeof o.level === 'number' && Number.isInteger(o.level) && o.level >= 1 && o.level <= 100 ? o.level : null
  return { cls: text(o.cls), asc: text(o.asc), level, skill: text(o.skill) }
}

export const isEmptyPreview = (p: SharePreview): boolean => !p.cls && !p.asc && p.level === null && !p.skill

/** The card's title and description, or null when the preview holds nothing (the generic card then stays). */
export function sharePreviewText(p: SharePreview): { title: string; description: string } | null {
  if (isEmptyPreview(p)) return null
  const who = [p.level !== null ? `Level ${p.level}` : null, p.asc ?? p.cls].filter(Boolean).join(' ')
  const title = `${who} — PoE2 Endgame Companion`
  const named = p.cls && p.asc ? `${p.asc} (${p.cls})` : (p.asc ?? p.cls)
  const parts = [named, p.level !== null ? `level ${p.level}` : null, p.skill ? `main skill ${p.skill}` : null].filter(Boolean).join(', ')
  return { title, description: `${parts.charAt(0).toUpperCase()}${parts.slice(1)}. Open the build to see what to fix first.` }
}
