"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { BASE_PATH } from "@/lib/basePath";
import { OfflineChip } from "@/components/OfflineChip";
import { OPEN_SEARCH_EVENT, preloadSearch } from "./CommandPalette";
import { NavMenu } from "./NavMenu";
import { usePrefs } from "@/hooks/usePrefs";
import { EndgameMenu } from "./EndgameMenu";
import { ENDGAME_LINKS, PRIMARY_LINKS, isActive, type NavLink } from "./navLinks";
import { CURRENT_PATCH } from "@/lib/constants";
import { Icon } from "@/components/v2/Icon";
import { TopNav, TopNavItem } from "@/components/v2/TopNav";

const noSubscribe = () => () => {};
/** "⌘K" on Apple devices, "Ctrl K" elsewhere. The static HTML says "Ctrl K". */
function useShortcutLabel() {
  return useSyncExternalStore(
    noSubscribe,
    () => (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "⌘K" : "Ctrl K"),
    () => "Ctrl K"
  );
}

/**
 * View Transitions between routes (MP1). Next's Link navigates in the same document, so the CSS
 * `@view-transition { navigation: auto }` rule only covers full loads; this wraps every plain left click on an
 * internal link in `document.startViewTransition` and finishes the transition once the new route has committed.
 * Unsupported browsers and reduced motion keep plain navigation (no polyfill).
 */
function useRouteTransitions(pathname: string) {
  const router = useRouter();
  const done = useRef<(() => void) | null>(null);
  // True from startViewTransition until its `finished` settles: never start a second one on top of it.
  const active = useRef(false);

  useEffect(() => {
    done.current?.();
    done.current = null;
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (active.current || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href);
      if (url.origin !== location.origin || (BASE_PATH && !url.pathname.startsWith(BASE_PATH))) return;
      const path = url.pathname.slice(BASE_PATH.length) || "/";
      const here = location.pathname.slice(BASE_PATH.length) || "/";
      if (path.replace(/\/$/, "") === here.replace(/\/$/, "")) return;
      // Ahead of Link's own handler, which skips a prevented click.
      e.preventDefault();
      active.current = true;
      const transition = document.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            done.current = resolve;
            // A navigation that never commits must not freeze the page.
            setTimeout(resolve, 1500);
            router.push(path + url.search + url.hash);
          })
      );
      // A transition that gets skipped (a full-page load or another transition took over, as on a route Next can't
      // resolve client-side) rejects these promises; that is a harmless fallback to plain navigation, not a page error.
      const ignore = () => {};
      transition.ready.catch(ignore);
      transition.updateCallbackDone.catch(ignore);
      transition.finished.then(ignore, ignore).then(() => {
        active.current = false;
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);
}

export function NavBar() {
  const pathname = usePathname();
  const { playerStage } = usePrefs();
  // Returning endgame players keep the one-click Endgame links on wide screens.
  const inline = playerStage === "farming";
  const shortcut = useShortcutLabel();
  useRouteTransitions(pathname);

  const item = (link: NavLink) => ({ href: link.href, label: link.label, icon: link.icon, current: isActive(link, pathname) });

  return (
    // Above 980px the links show as text; at 980px and below they move to the tab bar (MobileTabBar) and this row
    // hides in CSS, except in compact mode, which hides the tab bar and keeps these as icons.
    <TopNav
      label="Primary"
      dense={inline}
      links={PRIMARY_LINKS.map(item)}
      menu={
        <>
          <div className={inline ? "contents min-[1100px]:hidden" : "contents"}>
            <EndgameMenu />
          </div>
          {inline ? (
            <div className="hidden min-[1100px]:contents">
              {ENDGAME_LINKS.map((link) => (
                <TopNavItem key={link.href} {...item(link)} />
              ))}
            </div>
          ) : null}
        </>
      }
      search={
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT))}
          // Warm the lazily loaded dialog before the click lands.
          onPointerEnter={preloadSearch}
          onFocus={preloadSearch}
          // Named by its word, not an aria-label: WCAG 2.5.3 wants the name to hold the visible text, and an
          // aria-label of "Search" didn't hold the visible "Ctrl K". Below 1100px the word is visually hidden (v2.css).
          // The shortcut is announced through aria-keyshortcuts, so the kbd is hidden from the name.
          aria-keyshortcuts="Control+K Meta+K"
          className="topnav-search nav-search"
        >
          <Icon name="search" size={16} />
          <span>Search</span>
          {/* Keyboard hint is noise on touch devices, which never see this field (it hides at 980px). */}
          <kbd aria-hidden="true">{shortcut}</kbd>
        </button>
      }
      status={<OfflineChip />}
      patch={
        <>
          <span className="patch-word max-sm:hidden">Patch </span>
          {CURRENT_PATCH}
        </>
      }
      account={<NavMenu />}
    />
  );
}
