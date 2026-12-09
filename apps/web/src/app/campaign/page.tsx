import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/pageMeta";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = pageMeta("Campaign", "An act-by-act checklist for the campaign. Coming soon.");

export default function CampaignPage() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Acts 1 to 6"
        title="Campaign"
        accent="checklist"
        description="The act-by-act checklist is being built. Until then, the endgame checklist starts where the campaign ends."
      />
      <div className="card p-6">
        <h2 className="font-semibold text-ink">Coming soon</h2>
        <p className="mt-1 text-sm text-ink-dim">Nothing to tick yet. New to the game? Start with the basics.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/start" className="btn btn-primary">Start here</Link>
          <Link href="/checklist" className="btn btn-secondary">Endgame checklist</Link>
        </div>
      </div>
    </div>
  );
}
