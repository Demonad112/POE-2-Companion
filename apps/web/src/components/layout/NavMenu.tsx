'use client'

import Link from '@/components/shared/Link'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useCloseOnBack } from '@/lib/closeOnBack'
import { CURRENT_PATCH, LEAGUE_LABEL } from '@/lib/constants'
import { applyCompact, compactMode } from '@/lib/compactMode'
import { useLocalStore } from '@/lib/localStore'
import { returnFocus } from '@/lib/focus'
import { Icon } from '@/components/v2/Icon'
import { DetailToggle } from '@/components/shared/Detail'

// The changelog is on every page's header but read only here, so it loads when the menu opens. If it can't, the link
// to every change is still under it.
const MenuChanges = dynamic(() => import('./MenuChanges').catch(() => ({ default: () => null })), {
  ssr: false,
  loading: () => <p className="mt-2 text-xs text-ink-mute">Loading…</p>,
})

/** Opens the Patch menu from elsewhere (the phone patch notice's ⓘ). */
export const OPEN_PATCH_MENU_EVENT = 'poe2:open-patch-menu'

/**
 * The menu button (the TopNav account slot), always visible, opening a short
 * what-changed list, the compact-mode switch and the Basic/Pro guide-detail switch. One control instead of several
 * keeps the bar usable at narrow widths.
 */
export function NavMenu() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const { on } = useLocalStore(compactMode)
  useCloseOnBack(open, useCallback(() => setOpen(false), []))

  // Keep <html data-compact> in step with the stored choice.
  useEffect(() => applyCompact(on), [on])

  useEffect(() => {
    const show = () => setOpen(true)
    window.addEventListener(OPEN_PATCH_MENU_EVENT, show)
    return () => window.removeEventListener(OPEN_PATCH_MENU_EVENT, show)
  }, [])

  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      returnFocus(ref.current, trigger.current)
      setOpen(false)
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  return (
    <div ref={ref} className="relative shrink-0" data-patch-badge>
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls="changelog-panel"
        aria-label="Menu"
        title={`Patch ${CURRENT_PATCH}: what changed and display options`}
        onClick={() => setOpen((v) => !v)}
        className="topnav-account"
      >
        <Icon name="cog" />
      </button>
      {open ? (
        <div
          id="changelog-panel"
          role="region"
          aria-label="What changed"
          className="card absolute top-[calc(100%+0.5rem)] right-0 z-30 w-[min(22rem,calc(100vw-1.5rem))] bg-[var(--surface)] p-4 text-sm"
          data-no-lift
          style={{ background: 'var(--surface)' }}
        >
          {/* The full patch note; on phones the banner shows only a short line. */}
          <p className="mb-3 border-b border-line pb-3 text-xs leading-relaxed text-ink-dim">
            Shipped data patch <strong className="font-semibold text-ink">{CURRENT_PATCH}</strong> ({LEAGUE_LABEL}).
          </p>
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={on}
              onChange={(e) => compactMode.set(() => ({ on: e.target.checked }))}
            />
            <span>
              <span className="font-medium text-ink">Compact mode</span>
              <span className="block text-xs text-ink-mute">Narrow second-monitor layout on the home page.</span>
            </span>
          </label>
          <div className="mt-2 flex items-center justify-between gap-3" data-detail-setting>
            <span>
              <span className="font-medium text-ink">Guide detail</span>
              <span className="block text-xs text-ink-mute">Basic: what to do. Pro: the why and the numbers.</span>
            </span>
            <DetailToggle />
          </div>
          <h2 className="eyebrow mt-3 border-t border-line pt-3">What changed</h2>
          <MenuChanges />
          <Link
            href="/methodology/#latest-changes"
            onClick={() => setOpen(false)}
            className="mt-3 flex min-h-[var(--tap-min)] items-center border-t border-line pt-3 text-xs text-accent hover:text-ink"
          >
            See all changes →
          </Link>
        </div>
      ) : null}
    </div>
  )
}
