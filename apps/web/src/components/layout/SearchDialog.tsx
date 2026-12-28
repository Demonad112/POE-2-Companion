"use client";

/**
 * The search dialog itself — loaded on first open, so the index of every
 * checklist step, cluster, strategy and boss isn't in every page's bundle.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { searchIndex, type SearchCategory, type SearchEntry } from "@/lib/searchIndex";
import { SEARCH_BACKDROP, SEARCH_FOOTER, SEARCH_FRAME, SEARCH_INPUT, SEARCH_PLACEHOLDER, SEARCH_SCRIM } from "./searchStyles";

const LISTBOX_ID = "search-results";
const optionId = (i: number) => `search-result-${i}`;

const CATEGORY_COLORS: Record<SearchCategory, string> = {
  Checklist: "text-[var(--good)]",
  Atlas: "text-chaos",
  Strategy: "text-[var(--accent)]",
  Boss: "text-[var(--danger)]",
  Build: "text-cold",
  Mistake: "text-[var(--danger)]",
  Glossary: "text-ink-dim",
  Character: "text-[var(--accent)]",
  Page: "text-ink-dim",
};

export default function SearchDialog({
  onClose,
  onChoose,
  initialQuery = "",
}: {
  onClose: () => void;
  onChoose?: () => void;
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // In the same commit as the swap from the loading shell: a frame later, a key pressed in between is lost and a
  // selection made in between is undone.
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    // Text typed into the loading shell carries over; keep the caret after it.
    input.setSelectionRange(input.value.length, input.value.length);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return searchIndex.slice(0, 8);
    // Rank title matches above subtitle-only matches, so e.g. searching
    // "Xesht" surfaces the Xesht boss entry itself before a checklist step
    // that merely mentions Xesht in passing.
    return searchIndex
      .map((entry) => {
        const title = entry.title.toLowerCase();
        const subtitle = entry.subtitle.toLowerCase();
        let score = -1;
        if (title.startsWith(q)) score = 3;
        else if (title.includes(q)) score = 2;
        else if (subtitle.includes(q) || entry.aliases?.some((alias) => alias.toLowerCase().includes(q))) score = 1;
        return { entry, score };
      })
      .filter((r) => r.score >= 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20)
      .map((r) => r.entry);
  }, [query]);

  // Arrow keys can move the highlight past the list's scroll box: keep it in view.
  useEffect(() => {
    document.getElementById(optionId(activeIndex))?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const goTo = (entry: SearchEntry) => {
    onChoose?.();
    onClose();
    const samePage = window.location.pathname.replace(/\/$/, "").endsWith(entry.href);
    if (!samePage) {
      router.push(`${entry.href}#${entry.id}`);
      return;
    }
    // Same page: set the hash directly. That fires a real hashchange, which
    // the tabs and the highlighter listen for. router.push changes it through
    // history.pushState, which fires none, and waiting for its asynchronous
    // commit before announcing one raced under load.
    if (decodeURIComponent(window.location.hash.slice(1)) === entry.id) {
      // Unchanged hash fires nothing; re-announce so it scrolls back to it.
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    } else {
      window.location.hash = entry.id;
    }
  };

  return (
    <div className={SEARCH_BACKDROP}>
      {/* Click outside to close. A pointer shortcut only: Esc and the footer button do it by keyboard. */}
      <button type="button" tabIndex={-1} aria-hidden="true" className={SEARCH_SCRIM} onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Search" className={SEARCH_FRAME}>
        <input
          ref={inputRef}
          role="combobox"
          aria-label="Search the guide"
          aria-expanded="true"
          aria-controls={LISTBOX_ID}
          aria-autocomplete="list"
          aria-activedescendant={results[activeIndex] ? optionId(activeIndex) : undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIndex((i) => Math.min(i + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIndex((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              if (results[activeIndex]) goTo(results[activeIndex]);
            }
          }}
          placeholder={SEARCH_PLACEHOLDER}
          className={SEARCH_INPUT}
        />
        {results.length === 0 && (
          <p className="px-4 py-6 text-center text-sm text-ink-mute" role="status">
            No results
          </p>
        )}
        <ul id={LISTBOX_ID} role="listbox" aria-label="Search results" className="max-h-80 overflow-y-auto py-2" hidden={results.length === 0}>
          {results.map((entry, i) => (
            <li key={entry.id} role="presentation">
              <button
                id={optionId(i)}
                type="button"
                role="option"
                aria-selected={i === activeIndex}
                tabIndex={-1}
                onClick={() => goTo(entry)}
                // Move, not enter: a list scrolled by the arrow keys slides rows under a still pointer, and
                // mouseenter would then steal the highlight back.
                onMouseMove={() => i !== activeIndex && setActiveIndex(i)}
                className={`flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors ${
                  i === activeIndex ? "bg-[var(--accent-soft)] shadow-[inset_3px_0_0_var(--accent)]" : ""
                }`}
              >
                <span
                  className={`mt-0.5 shrink-0 text-[length:var(--fs-11)] font-medium tracking-wide uppercase ${CATEGORY_COLORS[entry.category]}`}
                >
                  {entry.category}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">
                    {entry.title}
                  </span>
                  <span className="block truncate text-xs text-ink-mute">
                    {entry.subtitle}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className={SEARCH_FOOTER}>
          <span>↑↓ to navigate · Enter to select</span>
          <button type="button" className="hit-area hover:text-ink" onClick={onClose}>
            Esc to close
          </button>
        </div>
      </div>
    </div>
  );
}
