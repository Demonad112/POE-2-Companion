/**
 * The server-side hop every poe.ninja and build-site read goes through.
 *
 * poe.ninja, pobb.in, Maxroll and the rest send no CORS headers, so the browser
 * cannot call them directly. A proxy is that hop, and it serves /api/character,
 * /api/ladder, /api/pob-link and /api/health.
 *
 * There is no default: the old Vercel proxy only allowed the retired *.pages.dev
 * origin, so it could not serve this site. With NEXT_PUBLIC_NINJA_PROXY_BASE
 * unset, PROXY_ENABLED is false and every call site answers "paste the code"
 * without a request. Set it (at build time) once a proxy that allows this
 * origin exists, e.g. a route on this site's own Worker.
 *
 * Lives here rather than in the import bar because the ladder comparison needs
 * the same base, and two copies of a URL are two chances to point at different
 * deployments.
 */
export const PROXY_BASE = (process.env.NEXT_PUBLIC_NINJA_PROXY_BASE ?? '').trim().replace(/\/+$/, '')

/** False when no proxy is configured: imports that need one fail fast and point at Paste. */
export const PROXY_ENABLED = PROXY_BASE !== ''

/**
 * poe.ninja put the character model and the builds search behind a Cloudflare
 * challenge on 2026-11-18 (NP1-1), so URL import and the ladder grade fail
 * every time. While this is true the import box opens on Paste and the ladder
 * request is skipped (it would only cost a request and up to LADDER_GRACE_MS
 * per analysis). The URL tab is hidden (F10, `URL_TAB_SHOWN` in ImportBar);
 * its code, the share target and `?import=` links stay, so set this to false
 * when sanctioned access returns and the tab comes back with them.
 */
export const NINJA_IMPORT_BLOCKED = true

/** The character page's one-line prompt, which names the import that works today. */
export const IMPORT_PROMPT = NINJA_IMPORT_BLOCKED
  ? "Paste the PoB code from poe.ninja's character page and see the top things to fix first."
  : 'Paste your poe.ninja character and see the top things to fix first.'

/** The empty state under the import box. */
export const EMPTY_PROMPT = NINJA_IMPORT_BLOCKED
  ? 'Paste a PoB code above and press Analyse code.'
  : 'Paste a poe.ninja URL above and press Analyse.'
