/**
 * What a shared character link shows in a Discord or Reddit card (F11): character name, base class, ascendancy, level
 * and main skill. The name is shown when the analysis has one (poe.ninja imports; a PoB code has none), as the owner
 * approved on 2026-12-18. The account name is never read.
 *
 * Pure and import-free so the Cloudflare Worker can import it by its own subpath (`@poe2/core/share-preview`) without
 * pulling in the analysis engine. The web app builds a `SharePreview` from the analysis; the Worker validates what the
 * client sent with `sanitizeSharePreview`, so it never stores or renders more than these five fields.
 */

export interface SharePreview {
  /** In-game character name. Null for a PoB code (no name) or a name that fails the character-name check. */
  name: string | null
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

/** PoE character names: letters, digits and underscores. Anything else (spaces, markup) is dropped. */
export const PREVIEW_NAME_MAX = 32
const NAME_RE = /^[\p{L}\p{N}_]+$/u
const charName = (v: unknown): string | null => {
  if (typeof v !== 'string') return null
  const t = v.trim()
  return t && t.length <= PREVIEW_NAME_MAX && NAME_RE.test(t) ? t : null
}

const text = (v: unknown): string | null => {
  if (typeof v !== 'string') return null
  const t = v.replace(/\s+/g, ' ').trim()
  return t && t.length <= PREVIEW_TEXT_MAX && TEXT_RE.test(t) ? t : null
}

/** The analysis fields a preview is built from (a subset of `Analysis`, so callers pass the whole analysis). */
export interface PreviewSource {
  identity: { name?: string | null; className: string | null; level: number | null }
  dps: { primary: { name: string } | null; mainSkill?: { exportMain: string } | null }
}

/**
 * `baseOf` maps an ascendancy name to its base class (core's `baseClassOf`); it is a parameter so this module stays
 * import-free. The account name is not read.
 */
export function sharePreviewOf(a: PreviewSource, baseOf: (className: string | null) => string | null): SharePreview {
  const className = a.identity.className
  const base = baseOf(className)
  const asc = className && className.toLowerCase() !== base?.toLowerCase() ? className : null
  return sanitizeSharePreview({
    name: a.identity.name ?? null,
    cls: base ?? (asc ? null : className),
    asc,
    level: a.identity.level,
    skill: a.dps.primary?.name ?? a.dps.mainSkill?.exportMain ?? null,
  })
}

/** Exactly the five fields, each checked; anything else is dropped. Never throws. */
export function sanitizeSharePreview(input: unknown): SharePreview {
  const o = input && typeof input === 'object' && !Array.isArray(input) ? (input as Record<string, unknown>) : {}
  const level = typeof o.level === 'number' && Number.isInteger(o.level) && o.level >= 1 && o.level <= 100 ? o.level : null
  return { name: charName(o.name), cls: text(o.cls), asc: text(o.asc), level, skill: text(o.skill) }
}

/** Empty when no build field is set: a name alone does not make a card. */
export const isEmptyPreview = (p: SharePreview): boolean => !p.cls && !p.asc && p.level === null && !p.skill

/** The card's title and description, or null when the preview holds nothing (the generic card then stays). */
export function sharePreviewText(p: SharePreview): { title: string; description: string } | null {
  if (isEmptyPreview(p)) return null
  const who = [p.level !== null ? `Level ${p.level}` : null, p.asc ?? p.cls].filter(Boolean).join(' ')
  const title = `${[p.name, who].filter(Boolean).join(', ') || 'Shared build'} — PoE2 Endgame Companion`
  const named = p.cls && p.asc ? `${p.asc} (${p.cls})` : (p.asc ?? p.cls)
  const parts = [named, p.level !== null ? `level ${p.level}` : null, p.skill ? `main skill ${p.skill}` : null].filter(Boolean).join(', ')
  return { title, description: `${parts.charAt(0).toUpperCase()}${parts.slice(1)}. Open the build to see what to fix first.` }
}
