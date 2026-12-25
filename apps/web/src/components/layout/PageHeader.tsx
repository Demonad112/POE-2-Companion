import type { ReactNode } from "react";
import { Triad } from "@/components/layout/Triad";
import { CURRENT_PATCH, LEAGUE_LABEL } from "@/lib/constants";
import { CHECKED_GAME } from "@/data/checkedGame";

/**
 * The one page header: eyebrow, two-tone title, rule, description, meta row.
 * `accent` is the gold word and is rendered after `title` (`Character` +
 * `analysis`). Home keeps its own hero and does not use this.
 */
export function PageHeader({
  eyebrow,
  title,
  accent,
  description,
  source,
  tool,
}: {
  eyebrow: string;
  title: string;
  accent: string;
  description: ReactNode;
  /** Where the page's numbers come from, e.g. "poe.ninja". */
  source?: string;
  /** The home tool card this page opens from; its title morphs into this one (MP1, styles/motion.css). */
  tool?: "campaign" | "checklist" | "atlas" | "dashboard" | "character";
}) {
  return (
    <header className="page-title">
      <div className="label-metric">{eyebrow}</div>
      <h1 data-vt={tool} className="mt-2 font-heading text-[length:var(--fs-36)] max-[340px]:text-[length:var(--fs-22)] min-[981px]:text-[length:var(--fs-64)] leading-[1.04] font-bold text-ink">
        {title} <span className="text-gradient-gold">{accent}</span>
      </h1>
      <Triad />
      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-dim">{description}</p>
      {/* Phones drop it: the banner and header badge already name the patch. */}
      <p className="label-metric mt-3 max-[981px]:hidden">
        Data {CURRENT_PATCH} · checked {CHECKED_GAME.patch} · {LEAGUE_LABEL}
        {source ? ` · ${source}` : ""}
      </p>
    </header>
  );
}
