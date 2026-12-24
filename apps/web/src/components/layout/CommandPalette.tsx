"use client";

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useCloseOnBack } from "@/lib/closeOnBack";
import { focusIfLost } from "@/lib/focus";
import { SEARCH_BACKDROP, SEARCH_FOOTER, SEARCH_FRAME, SEARCH_INPUT, SEARCH_PLACEHOLDER, SEARCH_SCRIM } from "./searchStyles";

/** Loaded on first open — see SearchDialog. */
const loadSearchDialog = () => import("./SearchDialog");
const SearchDialog = lazy(loadSearchDialog);

/** Fetch the dialog chunk ahead of the first open (trigger hover/focus). */
export const preloadSearch = () => void loadSearchDialog();

export const OPEN_SEARCH_EVENT = "app:open-search";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  // What was typed into the shell while the dialog's chunk loaded; the dialog starts from it.
  const [draft, setDraft] = useState("");
  useCloseOnBack(open, useCallback(() => setOpen(false), []));
  // What had focus before the dialog took it. Cleared when a result is chosen: focus then follows the destination.
  const opener = useRef<HTMLElement | null>(null);
  const rememberOpener = () => {
    const el = document.activeElement;
    // Ctrl+K also closes: keep the first opener rather than the dialog's own input.
    if (el instanceof HTMLElement && !el.closest('[role="dialog"]')) opener.current = el;
  };
  useEffect(() => {
    if (!open) return;
    // Runs after the dialog is gone, however it closed.
    return () => focusIfLost(opener.current);
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        preloadSearch();
        rememberOpener();
        setDraft("");
        setOpen((o) => !o);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onOpenEvent = () => {
      preloadSearch();
      rememberOpener();
      setDraft("");
      setOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_SEARCH_EVENT, onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpenEvent);
    };
  }, []);

  if (!open) return null;
  return (
    <Suspense fallback={<SearchShell value={draft} onChange={setDraft} onClose={() => setOpen(false)} />}>
      <SearchDialog
        initialQuery={draft}
        onClose={() => setOpen(false)}
        onChoose={() => {
          opener.current = null;
        }}
      />
    </Suspense>
  );
}

/**
 * The dialog's frame and input, shown until its chunk arrives (first open on a slow link): no blank flash, and
 * typing already works. Same classes as SearchDialog's frame, so nothing moves when it swaps in.
 */
function SearchShell({ value, onChange, onClose }: { value: string; onChange: (v: string) => void; onClose: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  return (
    <div className={SEARCH_BACKDROP}>
      {/* Click outside to close. A pointer shortcut only: Esc and the footer button do it by keyboard. */}
      <button type="button" tabIndex={-1} aria-hidden="true" className={SEARCH_SCRIM} onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Search" aria-busy="true" className={SEARCH_FRAME}>
        <input
          ref={inputRef}
          aria-label="Search the guide"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={SEARCH_PLACEHOLDER}
          className={SEARCH_INPUT}
        />
        <div className="h-[21rem]" aria-hidden="true" />
        <div className={SEARCH_FOOTER} aria-hidden="true">
          <span>↑↓ to navigate · Enter to select</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
