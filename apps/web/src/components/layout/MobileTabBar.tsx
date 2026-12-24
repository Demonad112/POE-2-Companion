"use client";

import Link from "@/components/shared/Link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useCloseOnBack } from "@/lib/closeOnBack";
import { keyboardOpen } from "@/lib/keyboardOpen";
import { returnFocus } from "@/lib/focus";
import { OPEN_SEARCH_EVENT, preloadSearch } from "./CommandPalette";
import { ProToggle } from "@/components/shared/ProToggle";
import { MORE_ICON, MORE_SECTIONS, PHONE_TABS, isActive } from "./navLinks";

/**
 * Phone navigation: Home, Progress, Character, Builds and More in a bar fixed to the bottom of the screen.
 * More holds every other route (Campaign and the Atlas first) plus Search and the Basic/Pro switch.
 * Shown at 980px and below only (styles/nav.css); compact mode hides it. It
 * sits after <main> in the DOM, so the focus order is header, main, tab bar.
 * It also hides while the on-screen keyboard is up, so it never covers the
 * field being typed in.
 */
export function MobileTabBar() {
  const pathname = usePathname();
  const typing = useKeyboardOpen();
  const [more, setMore] = useState(false);
  useCloseOnBack(more, useCallback(() => setMore(false), []));
  const sheet = useRef<HTMLDivElement>(null);
  const moreButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!more) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      returnFocus(sheet.current, moreButton.current);
      setMore(false);
    };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [more]);
  // More is current only on a page no tab covers (Start, Trade, What's new, Methodology).
  const tabActive = PHONE_TABS.some((l) => isActive(l, pathname));
  const moreActive = !tabActive && MORE_SECTIONS.some((s) => s.links.some((l) => isActive(l, pathname)));

  return (
    <>
      {more && !typing ? (
        <div ref={sheet} id="more-sheet" role="region" aria-label="More" className="more-sheet card p-2" data-no-lift>
          {MORE_SECTIONS.map((section) => (
            <div key={section.title}>
              <p className="eyebrow px-3 pt-2">{section.title}</p>
              <ul>
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={isActive(link, pathname) ? "page" : undefined}
                      onClick={() => setMore(false)}
                      className="flex min-h-[var(--tap-min)] items-center px-3 text-sm text-ink-dim aria-[current=page]:text-accent"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2 border-t border-line px-3 pt-3 pb-2">
            <button
              type="button"
              className="hit-area border border-line px-2.5 py-1 text-xs text-ink-dim"
              onClick={() => {
                // This button closes with the sheet: search returns focus to More instead.
                moreButton.current?.focus();
                setMore(false);
                window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
              }}
              // Warm the lazily loaded dialog before the tap lands.
              onPointerDown={preloadSearch}
              onFocus={preloadSearch}
            >
              Search
            </button>
            <ProToggle />
          </div>
        </div>
      ) : null}
      <nav aria-label="Tools" className="tab-bar" data-keyboard-open={typing ? "" : undefined}>
        <ul>
          {PHONE_TABS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} onClick={() => setMore(false)} aria-current={isActive(link, pathname) ? "page" : undefined}>
                {link.icon}
                <span>{link.short}</span>
              </Link>
            </li>
          ))}
          <li>
            <button
              ref={moreButton}
              type="button"
              aria-expanded={more}
              aria-controls="more-sheet"
              aria-current={moreActive && !more ? "page" : undefined}
              onClick={() => setMore((v) => !v)}
            >
              {MORE_ICON}
              <span>More</span>
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}

/** True while the visual viewport is much shorter than the layout viewport. */
function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setOpen(keyboardOpen(window.innerHeight, vv.height, vv.scale));
    // Rotating changes innerHeight without always resizing the visual
    // viewport, so the window resize keeps the bar from staying hidden.
    vv.addEventListener("resize", update);
    window.addEventListener("resize", update);
    return () => {
      vv.removeEventListener("resize", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return open;
}
