import { shareApiRoot } from './shareApi'

/**
 * The anonymous error beacon (0.6): `{ kind, route }` to the Worker's `POST /api/err`, which keeps a per-day count and
 * nothing else (worker/errBeacon.ts). Never a message, URL, character or user agent: `kind` and `route` come from fixed
 * lists, so a bug report still needs "Copy details" on the error page.
 *
 * Off when short links are off (`NEXT_PUBLIC_SHARE_API_BASE` unset): that variable is what says this Worker is there.
 * Each kind is sent at most once per page load, so one broken render loop is one count.
 */
export type ErrKind = 'render' | 'uncaught' | 'rejection' | 'analyze' | 'engine'

const ROUTES = new Set(['character', 'atlas', 'checklist', 'dashboard', 'trade', 'whats-new', 'methodology'])

/** The first path segment as the Worker counts it: `home`, a known section, or `other`. */
export function errRoute(pathname: string, basePath: string = process.env.NEXT_PUBLIC_BASE_PATH ?? ''): string {
  const rest = basePath && pathname.startsWith(basePath) ? pathname.slice(basePath.length) : pathname
  const first = rest.split('/').filter(Boolean)[0] ?? ''
  if (!first) return 'home'
  return ROUTES.has(first) ? first : 'other'
}

const sent = new Set<ErrKind>()

/** Fire and forget. Returns whether a beacon was handed to the browser (for tests). */
export function reportError(kind: ErrKind, opts: { base?: string } = {}): boolean {
  if (typeof window === 'undefined' || sent.has(kind)) return false
  const root = shareApiRoot(window.location.href, opts.base)
  if (!root) return false
  sent.add(kind)
  const body = JSON.stringify({ kind, route: errRoute(window.location.pathname) })
  const url = new URL('api/err', root).href
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      return navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }))
    }
    void fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => undefined)
    return true
  } catch {
    return false
  }
}

/** Uncaught errors and unhandled rejections, once each per page load. Returns the cleanup. */
export function installErrorBeacon(): () => void {
  const onError = () => reportError('uncaught')
  const onRejection = () => reportError('rejection')
  window.addEventListener('error', onError)
  window.addEventListener('unhandledrejection', onRejection)
  return () => {
    window.removeEventListener('error', onError)
    window.removeEventListener('unhandledrejection', onRejection)
  }
}

/** Test hook: forget which kinds were sent. */
export function resetErrorBeacon(): void {
  sent.clear()
}
