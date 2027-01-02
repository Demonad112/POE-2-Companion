"use client";

import Link from "next/link";
import { useState } from "react";
import { StrategyTierBadge } from "@/components/dashboard/StrategyTierBadge";
import { Detail, DetailToggle } from "@/components/shared/Detail";
import { atlasClusters } from "@/data/atlasTree";
import { TIER_LISTS_10, TIER_LISTS_10_FETCHED } from "@/data/sourceMeta";
import { rankedStrategies } from "@/data/strategies";
import { MECHANICS, atlasMechanicHref } from "@/lib/atlasMechanic";
import type { Mechanic } from "@/lib/types";
import { isShown } from "@/lib/visibleRows";

type TierListId = keyof typeof TIER_LISTS_10;

const listsOf = (s: (typeof rankedStrategies)[number]) => (s.source.tierLists ?? []) as TierListId[];
/** "Maxroll 1.0 endgame farming tier list (Dec 17)" → "Maxroll". */
const siteName = (id: TierListId) => TIER_LISTS_10[id].name.split(" 1.0")[0];
const USED = (Object.keys(TIER_LISTS_10) as TierListId[]).filter((id) => rankedStrategies.some((s) => listsOf(s).includes(id)));

/** Only mechanics a shown strategy has, so no choice leads to an empty list. */
export const FARM_MECHANICS = MECHANICS.filter((m) => rankedStrategies.some((s) => s.mechanics.includes(m)));

/** The published order is kept; null is every strategy. */
export const strategiesFor = (mechanic: Mechanic | null) =>
  mechanic ? rankedStrategies.filter((s) => s.mechanics.includes(mechanic)) : rankedStrategies;

/** Links a row to its first mechanic with nodes shown on the Atlas page; nothing when it has none. */
function AtlasLink({ strategy: s }: { strategy: (typeof rankedStrategies)[number] }) {
  const mechanic = s.mechanics.find((m) => atlasClusters.some((c) => c.group === "mechanic-subtree" && c.mechanic === m && isShown(c)));
  if (!mechanic) return null;
  return (
    <Link href={atlasMechanicHref(mechanic)} className="inline-flex min-h-11 items-center self-start text-sm text-accent underline">
      See its Atlas nodes<span className="sr-only">: {s.name}</span>
    </Link>
  );
}

/**
 * The ranked farming strategies with a 1.0 source (`FARM_LIST_PUBLIC`): `summary` in Basic, `atlasSetup` in Pro. The
 * investment and risk ratings stay off it, because no 1.0 source backs them.
 */
export function FarmList() {
  const [mechanic, setMechanic] = useState<Mechanic | null>(null);
  const shown = strategiesFor(mechanic);
  // Phones fold the filter behind one button (TASTE.md); from 981px it always shows.
  const [open, setOpen] = useState(false);
  return (
    <section data-testid="farm-list" className="flex flex-col gap-3">
      <div className="flex justify-end">
        <DetailToggle />
      </div>
      <button
        type="button"
        className="btn btn-secondary self-start min-[981px]:hidden"
        aria-expanded={open}
        aria-controls="farm-filters"
        onClick={() => setOpen((o) => !o)}
      >
        {mechanic ? "Filters (1 active)" : "Filters"}
      </button>
      <div
        id="farm-filters"
        role="group"
        aria-label="Filter by mechanic"
        className={`${open ? "flex" : "hidden min-[981px]:flex"} flex-wrap gap-2`}
      >
        {[null, ...FARM_MECHANICS].map((m) => (
          <button
            key={m ?? "all"}
            type="button"
            aria-pressed={mechanic === m}
            className={`btn btn-sm min-h-11 capitalize ${mechanic === m ? "btn-primary" : "btn-quiet"}`}
            onClick={() => setMechanic(m)}
          >
            {m ?? "All"}
          </button>
        ))}
      </div>
      <p role="status" className="text-sm text-ink-mute">
        {mechanic ? `Showing ${shown.length} of ${rankedStrategies.length} strategies.` : ""}
      </p>
      <ol data-surface="data" className="card overflow-hidden p-0!">
        {shown.map((s) => (
          <li id={s.id} key={s.id} className="flex scroll-mt-24 gap-3 border-b border-line p-4 last:border-b-0 sm:gap-4 sm:p-5">
            <StrategyTierBadge tier={s.tier} />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <h2 className="title-sentence text-ink">{s.name}</h2>
              <p className="text-ink">
                <Detail text={{ basic: s.summary ?? s.atlasSetup, pro: s.atlasSetup }} />
              </p>
              <p className="text-sm text-ink-mute">Ranked by {listsOf(s).map(siteName).join(", ")}</p>
              <AtlasLink strategy={s} />
            </div>
          </li>
        ))}
      </ol>
      <p className="text-sm leading-relaxed text-ink-dim">
        S is best. Ranks are a rough 1.0 order from these tier lists, read {TIER_LISTS_10_FETCHED}:
      </p>
      <ul className="flex flex-col text-sm">
        {USED.map((id) => (
          <li key={id}>
            <a
              href={TIER_LISTS_10[id].url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center text-accent underline"
            >
              {TIER_LISTS_10[id].name}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
