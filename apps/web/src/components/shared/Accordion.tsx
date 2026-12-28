import type { ReactNode } from "react";
import { LazyMount } from "./LazyMount";

/** The fold's arrow, for use inside a <summary>. It follows its own <details>, not an outer open one. */
export function Chevron() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="size-3.5 shrink-0 text-ink-mute transition-transform [details[open]>summary_&]:rotate-90 [details[open]>summary_&]:text-[var(--accent)]"
    >
      <path
        d="M7.5 5l5 5-5 5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * A collapsible section built on native <details>.
 *
 * Deliberately not a stateful React disclosure: <details> gives keyboard
 * support, correct semantics for assistive tech, browser find-in-page
 * expansion and fragment-navigation expansion for free, and it renders
 * correctly before hydration — which matters on a statically exported site
 * where the character page is otherwise entirely client-driven.
 *
 * The `instrument` slot is the point of the collapsed row: a summary that
 * merely describes its section ("where each resistance comes from") hides
 * information behind a description of that information. Passing the actual
 * measurement — the DPS figure, four resistance pips, a danger bar — lets the
 * whole page be triaged without opening anything.
 */
export function Accordion({
  id,
  title,
  summary,
  badge,
  instrument,
  defaultOpen = false,
  lazy = false,
  anchors,
  children,
}: {
  id?: string;
  title: string;
  /** One-line preview shown while collapsed, so the section is scannable. */
  summary?: ReactNode;
  /** Short status chip, e.g. a count or a warning marker. */
  badge?: ReactNode;
  /** Right-aligned live readout — the section's headline measurement. */
  instrument?: ReactNode;
  defaultOpen?: boolean;
  /**
   * Mount the content on first open instead of up front. For heavy panels
   * only: lazy content isn't in the page until opened (or the browser is
   * idle), so list its inner ids in `anchors` to keep links to them working.
   */
  lazy?: boolean;
  /** With `lazy`: the ids inside the content. A URL hash naming one opens and mounts the panel. */
  anchors?: readonly string[];
  children: ReactNode;
}) {
  return (
    <details
      id={id}
      open={defaultOpen}
      data-surface="data" className="card group min-w-0 overflow-clip transition-[border-color,box-shadow,transform]"
    >
      <summary className="relative flex cursor-pointer list-none items-center gap-3 transition-colors hover:bg-white/[0.03] [--focus-offset:-2px] [&::-webkit-details-marker]:hidden">
        <Chevron />

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="h3">
              {title}
            </span>
            {badge}
          </span>
          {summary && (
            <span className="mt-0.5 block text-xs text-ink-dim group-open:hidden">
              {summary}
            </span>
          )}
        </span>

        {instrument && (
          // Hidden once open — the panel itself now shows the real thing, and
          // leaving a duplicate readout in the header just competes with it.
          <span className="shrink-0 group-open:hidden">{instrument}</span>
        )}
      </summary>

      <div className="dbody border-t border-line">
        {lazy ? <LazyMount anchors={anchors}>{children}</LazyMount> : children}
      </div>
    </details>
  );
}
