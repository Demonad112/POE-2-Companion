import type { Metadata } from "next";
import { pageMeta } from "@/lib/pageMeta";
import { PageHeader } from "@/components/layout/PageHeader";
import { ReliquaryPage } from "@/components/reliquary/ReliquaryPage";

export const metadata: Metadata = pageMeta("Campaign Reliquary", "All 26 permanent campaign rewards from Acts 1 to 6 as stained glass cards, with your running totals.");

export default function Page() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Acts 1 to 6"
        title="Campaign"
        accent="Reliquary"
        description="Light a card for every permanent reward you claim."
      />
      <ReliquaryPage />
    </div>
  );
}
