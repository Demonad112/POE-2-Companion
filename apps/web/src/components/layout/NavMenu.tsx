'use client'

import Link from '@/components/shared/Link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useCloseOnBack } from '@/lib/closeOnBack'
import { CURRENT_PATCH, LEAGUE_LABEL } from '@/lib/constants'
import { CHANGELOG, KIND_LABEL } from '@/data/changelog'
import { applyCompact, compactMode } from '@/lib/compactMode'
import { useLocalStore } from '@/lib/localStore'
import { returnFocus } from '@/lib/focus'
import { Icon } from '@/components/v2/Icon'
import { Detail, DetailToggle } from '@/components/shared/Detail'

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
          {/* It scrolls, so keyboard users need to reach it (axe scrollable-region-focusable). */}
          <ol tabIndex={0} aria-label="What changed, newest first" className="mt-2 max-h-72 space-y-3 overflow-y-auto">
            {CHANGELOG.map((entry) => (
              <li key={`${entry.patch}-${entry.date}`}>
                <div className="font-mono text-xs text-ink-dim">
                  Patch {entry.patch} · {entry.date}{entry.patch.startsWith("0.5.") ? " · Historical" : ""}
                </div>
                <ul className="mt-1 space-y-1 text-xs">
                  {entry.items.map((item) => (
                    <li key={typeof item.text === 'string' ? item.text : item.text.basic} className={item.kind === 'caveat' ? 'text-warn' : 'text-ink-dim'}>
                      <span className="eyebrow mr-1.5">{KIND_LABEL[item.kind]}</span>
                      {typeof item.text === 'string' ? item.text : <Detail text={item.text} />}
                      {item.source ? (
                        <> <a className="text-accent underline" href={item.source.href}>{item.source.label}</a></>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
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
