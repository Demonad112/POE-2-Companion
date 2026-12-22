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
import { FARM_PUBLIC } from "@/lib/farmAvailability";

export const metadata: Metadata = FARM_PUBLIC
  ? pageMeta('Farming Dashboard', 'What to farm, what bosses need, and which builds are strong right now.')
  : { ...pageMeta('Endgame', 'Follow the checklist into maps, then plan your Atlas tree.'), robots: { index: false } }

/**
 * Farm hidden: while `FARM_PUBLIC` is false the route renders only the short endgame page, so a direct URL, an old #farm-* or
 * #quick-* hash, or a client navigation can't mount the planner or the old panels. Their source stays for the return.
 */
export default function DashboardPage() {
  return FARM_PUBLIC ? <FarmDashboard /> : <FarmHoldPage />;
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
