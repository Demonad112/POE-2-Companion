"use client";

import Link from "next/link";
import { usePersistedState } from "@/hooks/usePersistedState";
import { Gauge } from "@/components/shared/Gauge";
import { countIn } from "@/lib/progressCount";

/**
 * Home's Progress card. The checklist count lives on the Up next card above it (its bar of steps and "Step N of M"),
 * so this card carries the Atlas allocation alone and never repeats the step count.
 *
 * Totals come in as props (see `progressTotals`) rather than from the progress hooks, which import the full guide
 * data to count it.
 */
export function ProgressSummary({ atlasIds }: { atlasIds: string[] }) {
  const { state } = usePersistedState();
  const { allocatedClusterIds, allocatedForkIds } = state.atlas;
  const atlasDone = countIn(atlasIds, [...allocatedClusterIds, ...allocatedForkIds]);

  return (
    <div className="card h-full p-6" data-testid="home-progress">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="text-base">Progress</h2>
        <span className="text-xs text-ink-mute">Saved in this browser</span>
      </div>
      <Gauge done={atlasDone} total={atlasIds.length} label="Atlas allocation" />
      {atlasDone > 0 ? null : (
        <p className="mt-5 text-sm text-ink-dim">
          No Atlas nodes taken yet. Tick them in the{" "}
          <Link href="/atlas" className="text-accent underline underline-offset-2">
            Atlas Tree Planner
          </Link>{" "}
          as you allocate them.
        </p>
      )}
    </div>
  );
}
