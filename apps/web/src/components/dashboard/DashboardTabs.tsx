"use client";


/**
 * The dashboard's reference sections, one at a time: Strategies · Bosses ·
 * Builds · Milestones. Stacked, they ran to ~7,300px on a phone.
 *
 * A hash naming a strategy, boss or build (search results link that way)
 * switches to the tab that holds it, then scrolls to it and opens it.
 */

import { useEffect, useState } from "react";
import { TIER_LIST_PATCH, farmingStrategies } from "@/data/strategies";
import { LIVE_PATCH } from "@/lib/constants";
import { pinnacleBosses } from "@/data/bosses";
import { isShown } from "@/lib/visibleRows";
import { META_BUILDS, metaBuildsTab } from "@/lib/metaBuildsLive";
import { lineLabel, predatesLine } from "@/lib/patch";
import { currencyMilestones } from "@/data/currencyMilestones";
import { StrategyTable } from "./StrategyTable";
import { BossCard } from "./BossCard";
import { MetaBuildList } from "./MetaBuildList";
import { CurrencyMilestones } from "./CurrencyMilestones";
import { ProToggle } from "@/components/shared/ProToggle";
import { Segmented, tabPanelProps } from "@/components/shared/controls";

type TabId = "strategies" | "bosses" | "builds" | "milestones";

const BUILDS_TAB = metaBuildsTab(META_BUILDS);

const SHOWN_MILESTONES = currencyMilestones.filter(isShown);

const ALL_TABS: { id: TabId; label: string; count?: number }[] = [
  { id: "strategies", label: "Strategies", count: farmingStrategies.length },
  { id: "bosses", label: "Pinnacle bosses", count: pinnacleBosses.filter(isShown).length },
  { id: "builds", label: BUILDS_TAB.label, count: BUILDS_TAB.count },
  { id: "milestones", label: "Milestones", count: SHOWN_MILESTONES.length },
];

// Milestones come back once a row has a 1.0 source.
const TABS = ALL_TABS.filter((t) => t.id !== "milestones" || SHOWN_MILESTONES.length > 0);

function locate(id: string): TabId | null {
  if (farmingStrategies.some((s) => s.id === id)) return "strategies";
  if (pinnacleBosses.some((b) => b.id === id && isShown(b))) return "bosses";
  if ([...META_BUILDS.current, ...META_BUILDS.older].some((b) => b.id === id)) return "builds";
  if (SHOWN_MILESTONES.some((m) => m.id === id)) return "milestones";
  return null;
}

function Intro({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-sm leading-relaxed text-ink-dim">{children}</p>;
}

export function DashboardTabs() {
  const [tab, setTab] = useState<TabId>("strategies");

  useEffect(() => {
    const sync = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const found = id ? locate(id) : null;
      if (!found) return;
      setTab(found);
      requestAnimationFrame(() => {
        const el = document.getElementById(id);
        if (el instanceof HTMLDetailsElement) el.open = true;
        el?.scrollIntoView({ block: "start" });
      });
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  return (
    <div>
      <div className="mb-2 flex justify-end">
        <ProToggle />
      </div>
      <div data-bleed className="sticky top-0 z-10 -mx-4 mb-4 border-b border-line bg-surface px-4 py-2 sm:mx-0 sm:border-b-0 sm:p-0">
        <Segmented
          kind="tabs"
          label="Dashboard sections"
          options={TABS.map((t) => ({ value: t.id, label: t.label, count: t.count }))}
          value={tab}
          onChange={setTab}
          scroll
          idBase="dashboard"
        />
      </div>

      <div {...tabPanelProps("dashboard", tab)}>
        {tab === "strategies" ? (
          <>
            <Intro>
              Ranked by the {TIER_LIST_PATCH} creator tier list.
              {predatesLine(TIER_LIST_PATCH, LIVE_PATCH)
                ? ` Not yet re-checked for ${lineLabel(LIVE_PATCH)}, so treat the ranks as a starting point.`
                : ""}{" "}
              Tap a strategy for its expected return and how to run it.
            </Intro>
            <StrategyTable strategies={farmingStrategies} />
          </>
        ) : null}
        {tab === "bosses" ? (
          <>
            <Intro>What each pinnacle costs to enter. Tap a boss for the unlock route and fight notes.</Intro>
            <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {pinnacleBosses.filter(isShown).map((boss) => (
                <BossCard key={boss.id} boss={boss} />
              ))}
            </div>
          </>
        ) : null}
        {tab === "builds" ? (
          <>
            {META_BUILDS.current.length > 0 ? <MetaBuildList builds={META_BUILDS.current} /> : null}
            {META_BUILDS.older.length > 0 ? (
              <div className={META_BUILDS.current.length > 0 ? "mt-6" : undefined} data-testid="meta-builds-older">
                <Intro>
                  <span className="font-medium text-ink" data-testid="meta-builds-older-note">
                    Older data ({BUILDS_TAB.olderLine}).
                  </span>{" "}
                  {META_BUILDS.current.length === 0 ? `No ${lineLabel(LIVE_PATCH)} meta yet. ` : ""}
                  These were the {BUILDS_TAB.olderLine} meta, kept for reference: the {lineLabel(LIVE_PATCH)} trees and
                  skills can change any of them.
                </Intro>
                <MetaBuildList builds={META_BUILDS.older} />
              </div>
            ) : null}
          </>
        ) : null}
        {tab === "milestones" ? <CurrencyMilestones milestones={SHOWN_MILESTONES} /> : null}
      </div>
    </div>
  );
}
