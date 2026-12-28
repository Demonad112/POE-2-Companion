import type { ReactNode } from "react";
import { Triad } from "@/components/layout/Triad";
import { CURRENT_PATCH } from "@/lib/constants";
import { CHECKED_GAME } from "@/data/checkedGame";

/**
 * The one page header: eyebrow, two-tone title, rule, description. The banner and the header badge name the patch,
 * so the header says it only when the guide was checked against another patch than the data's (CL11).
 * `accent` is the gold word and is rendered after `title` (`Character` +
 * `analysis`). Home keeps its own hero and does not use this.
 */
export function PageHeader({
  eyebrow,
  title,
  accent,
  description,
  eyebrowStyle = "label",
  source,
  tool,
}: {
  eyebrow: string;
  title: string;
  accent: string;
  description: ReactNode;
  /** `sentence`: the v2 eyebrow (Inter, sentence case). `label`: the v1 mono capitals, until a page's redesign. */
  eyebrowStyle?: "label" | "sentence";
  /** Where the page's numbers come from, e.g. "PoB code". */
  source?: string;
  /** The home tool card this page opens from; its title morphs into this one (MP1, styles/motion.css). */
  tool?: "campaign" | "checklist" | "atlas" | "dashboard" | "character";
}) {
  return (
    <header className="page-title">
      <div className={eyebrowStyle === "sentence" ? "eyebrow" : "label-metric"}>{eyebrow}</div>
      <h1 data-vt={tool} className="mt-2 font-heading text-[length:var(--fs-36)] max-[340px]:text-[length:var(--fs-22)] min-[981px]:text-[length:var(--fs-64)] leading-[1.04] font-bold text-ink">
        {title} <span className="text-gradient-gold">{accent}</span>
      </h1>
      <Triad />
      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-dim">{description}</p>
      <HeaderMeta source={source} checked={checkedPatchLine(CURRENT_PATCH, CHECKED_GAME.patch)} />
    </header>
  );
}

/** "Guide checked against 1.0.1" while the data is on a newer patch than the guide's last check; null when they match. */
export function checkedPatchLine(dataPatch: string, checkedPatch: string): string | null {
  return dataPatch === checkedPatch ? null : `Guide checked against ${checkedPatch}`;
}

function HeaderMeta({ source, checked }: { source?: string; checked: string | null }) {
  const parts = [checked, source ? `Numbers from ${source}` : null].filter(Boolean);
  if (parts.length === 0) return null;
  // Phones drop it: the banner and the header badge already name the patch.
  return <p className="label-metric mt-3 max-[981px]:hidden">{parts.join(" · ")}</p>;
}
