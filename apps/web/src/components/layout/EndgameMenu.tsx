"use client";

import Link from "@/components/shared/Link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { returnFocus } from "@/lib/focus";
import { ENDGAME_LINKS, isActive } from "./navLinks";

/**
 * The header's "Endgame" disclosure: Checklist, Atlas, Farm and Trade search one
 * click deeper. Closes on Escape, an outside press, or choosing a link.
 */
export function EndgameMenu() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const current = ENDGAME_LINKS.some((l) => isActive(l, pathname));

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      returnFocus(ref.current, trigger.current);
      setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls="endgame-menu"
        aria-current={current ? "true" : undefined}
        onClick={() => setOpen((v) => !v)}
        data-current={current ? "" : undefined}
        className="topnav-menu"
      >
        <span className="nav-label">Endgame</span>
        <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <path d="M2.5 4.5 6 8l3.5-3.5" />
        </svg>
      </button>
      {open ? (
        <ul
          id="endgame-menu"
          className="card absolute top-[calc(100%+0.5rem)] left-0 z-30 w-52 p-1"
          style={{ background: "var(--surface)" }}
          data-no-lift
        >
          {ENDGAME_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={isActive(link, pathname) ? "page" : undefined}
                onClick={() => setOpen(false)}
                className="flex min-h-[var(--tap-min)] items-center px-3 text-sm text-ink-dim hover:bg-accent-soft hover:text-ink aria-[current=page]:text-accent"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
