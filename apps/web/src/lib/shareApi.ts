/**
 * Short links (`/character/<id>`), served by the Worker in worker/shares.ts. `NEXT_PUBLIC_SHARE_API_BASE` turns them
 * on at build time: empty (the default, and the GitHub Actions build) means off, `/` means this site's own origin, an
 * https URL means that origin. Off, or whenever the API fails, the site uses the `#pob=` link (./pobLink.ts), which
 * needs no server — so a short link is only ever an extra, never the only way to share. The error beacon
 * (./errBeacon.ts) goes to the same Worker.
 *
 * No imports: the error page loads this on every route (H1-1).
 */
export const SHARE_API_BASE = (process.env.NEXT_PUBLIC_SHARE_API_BASE || '').trim()

/** The API root for `base` as seen from `href`, or null when short links are off or the base is unusable. */
export function shareApiRoot(href: string, base: string = SHARE_API_BASE): URL | null {
  if (!base) return null
  try {
    const root = new URL(base.endsWith('/') ? base : `${base}/`, href)
    return root.protocol === 'https:' || root.hostname === 'localhost' || root.hostname === '127.0.0.1' ? root : null
  } catch {
    return null
  }
}
