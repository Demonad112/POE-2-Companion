import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/pageMeta";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = pageMeta("Starter builds", "Easy, cheap builds for a new league. Coming soon.");

export default function BuildsPage() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="For a new league"
        title="Starter"
        accent="builds"
        description="The starter build picker is being built. The ladder meta is on the Farm page."
      />
      <div className="card p-6">
        <h2 className="font-semibold text-ink">Coming soon</h2>
        <p className="mt-1 text-sm text-ink-dim">Filters for play style, difficulty and budget will appear here.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/dashboard" className="btn btn-secondary">See the ladder meta</Link>
          <Link href="/start" className="btn btn-primary">Start here</Link>
        </div>
      </div>
    </div>
  );
}
