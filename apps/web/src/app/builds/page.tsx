import { Suspense } from "react";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/pageMeta";
import { PageHeader } from "@/components/layout/PageHeader";
import { BuildPicker } from "@/components/builds/BuildPicker";

export const metadata: Metadata = pageMeta("Starter builds", "Easy, cheap builds for a new league. Filter by difficulty, budget and play style.");

export default function BuildsPage() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="For a new league"
        title="Starter"
        accent="builds"
        description="Pick something easy and cheap for your first league. This is not the ladder meta."
      />
      <Suspense fallback={null}>
        <BuildPicker />
      </Suspense>
    </div>
  );
}
