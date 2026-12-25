import type { Metadata } from "next";
import { pageMeta } from "@/lib/pageMeta";
import { BUILDS_PUBLIC } from "@/lib/pageAvailability";
import { PageHeader } from "@/components/layout/PageHeader";
import { BuildPicker } from "@/components/builds/BuildPicker";

export const metadata: Metadata = {
  ...pageMeta("Build guides and snapshots", "Find a starter guide or compare a leveling or endgame Path of Building snapshot."),
  ...(BUILDS_PUBLIC ? {} : { robots: { index: false } }),
};

export default function BuildsPage() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Campaign to endgame"
        title="Build"
        accent="guides"
        description="Find a campaign guide or compare a Path of Building snapshot."
      />
      <BuildPicker />
    </div>
  );
}
