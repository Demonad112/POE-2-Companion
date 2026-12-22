"use client";

import Link from "@/components/shared/Link";
import { ProgressStrip } from "@/components/v2/ProgressStrip";
import { usePersistedState } from "@/hooks/usePersistedState";

/**
 * Home's one-line progress under the hero: the first unticked checklist step, linked to it on the checklist, and the
 * steps done out of all. Only ids and titles come in (from `stepSummaries()` on the server page), so the guide data
 * stays out of the home bundle.
 */
export function HomeProgress({ steps }: { steps: { id: string; title: string }[] }) {
  const { state } = usePersistedState();
  const done = new Set(state.checklist.completedStepIds);
  const doneCount = steps.filter((s) => done.has(s.id)).length;
  const next = steps.find((s) => !done.has(s.id));
  const label = next ? (
    <>
      Next:{" "}
      <Link href={`/checklist#${next.id}`} className="text-ink underline-offset-2 hover:text-accent hover:underline">
        {next.title}
      </Link>
    </>
  ) : (
    "Checklist complete"
  );
  return <ProgressStrip label={label} done={doneCount} total={steps.length} data-testid="home-next" />;
}
