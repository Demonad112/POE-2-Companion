import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/pageMeta";
import { PageHeader } from "@/components/layout/PageHeader";
import { ChosenBuild } from "@/components/campaign/ChosenBuild";
import { CampaignChecklist } from "@/components/campaign/CampaignChecklist";

export const metadata: Metadata = pageMeta("Campaign", "An act-by-act checklist for Acts 1 to 6. Acts 1 to 4 are unverified drafts.");

export default function CampaignPage() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Acts 1 to 6"
        title="Campaign"
        accent="checklist"
        description="Tick off each act as you go. Your progress is saved in this browser."
      />
      <ChosenBuild />
      <CampaignChecklist />
      <p className="text-sm text-ink-mute">
        Finished the campaign? <Link href="/checklist" className="text-accent underline">Open the endgame checklist</Link>.
      </p>
    </div>
  );
}
