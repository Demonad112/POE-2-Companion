import type { Metadata } from "next";
import { pageMeta } from '@/lib/pageMeta'
import { commonMistakes } from "@/data/commonMistakes";
import { FarmPlanner } from "@/components/farm/FarmPlanner";
import { TierHeadroom } from "@/components/farm/TierHeadroom";
import { DashboardTabs } from "@/components/dashboard/DashboardTabs";
import { WarningPanel } from "@/components/shared/WarningPanel";
import { SectionTitle } from "@/components/shared/SectionTitle";
import { PageHeader } from "@/components/layout/PageHeader";
import { FarmHold } from "@/components/farm/FarmHold";
import { FarmList } from "@/components/farm/FarmList";
import { FARM_LIST_PUBLIC, FARM_PUBLIC } from "@/lib/farmAvailability";

export const metadata: Metadata = FARM_PUBLIC
  ? pageMeta('Farming Dashboard', 'What to farm, what bosses need, and which builds are strong right now.')
  : FARM_LIST_PUBLIC
    ? pageMeta('Farming strategies', 'Ten ways to farm the Path of Exile 2 endgame, ranked from the 1.0 tier lists.')
    : { ...pageMeta('Endgame', 'Follow the checklist into maps, then plan your Atlas tree.'), robots: { index: false } }

/**
 * While `FARM_PUBLIC` is false the route renders only the ranked list (or, with that off too, the short endgame page), so a
 * direct URL, an old #farm-* or #quick-* hash, or a client navigation can't mount the planner or the old panels. Their
 * source stays for the return.
 */
export default function DashboardPage() {
  if (FARM_PUBLIC) return <FarmDashboard />;
  return FARM_LIST_PUBLIC ? <FarmListPage /> : <FarmHoldPage />;
}

function FarmListPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        tool="dashboard"
        eyebrow="Endgame"
        title="Farming"
        accent="Strategies"
        description="Ten ways to farm the endgame, best first. Start with the highest one your build can handle."
      />
      <FarmList />
      <FarmHold />
    </div>
  );
}

function FarmHoldPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        tool="dashboard"
        eyebrow="Endgame"
        title="Start your"
        accent="endgame"
        description="Follow the checklist into maps, then plan your Atlas tree."
      />
      <FarmHold />
    </div>
  );
}

function FarmDashboard() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        tool="dashboard"
        eyebrow="Farming strategy"
        title="Farming"
        accent="Dashboard"
        source="community data"
        description="What to farm, what bosses need, and which builds are strong right now."
      />

      <section>
        <SectionTitle>Farm planner</SectionTitle>
        <FarmPlanner />
      </section>

      <TierHeadroom />

      <WarningPanel mistakes={commonMistakes} stage="dashboard" />

      <DashboardTabs />
    </div>
  );
}
