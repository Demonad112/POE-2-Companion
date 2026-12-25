"use client";

import Link from "@/components/shared/Link";
import { ProgressStrip } from "@/components/v2/ProgressStrip";
import { usePersistedState } from "@/hooks/usePersistedState";
import { nextStep, stepHref, type StepRef } from "@/lib/nextStep";
import { countIn } from "@/lib/progressCount";

/**
 * Home's one-line progress under the hero: the next step (`nextStep`: Campaign or Checklist, whichever the player is
 * on), linked to it, and the steps done out of all in that list. Only ids and titles come in (from the server page), so
 * the guide data stays out of the home bundle.
 */
export function HomeProgress({ campaign, checklist }: { campaign: StepRef[]; checklist: StepRef[] }) {
  const { state } = usePersistedState();
  const campaignDone = state.campaign?.doneStepIds ?? [];
  const checklistDone = state.checklist.completedStepIds;
  const next = nextStep({ campaign, checklist, campaignDone, checklistDone });
  const [steps, saved] = next?.list === "campaign" ? [campaign, campaignDone] : [checklist, checklistDone];
  const label = next ? (
    <>
      Next:{" "}
      <Link href={stepHref(next)} className="text-ink underline-offset-2 hover:text-accent hover:underline">
        {next.step.title}
      </Link>
    </>
  ) : (
    "Checklist complete"
  );
  return <ProgressStrip label={label} done={countIn(steps.map((s) => s.id), saved)} total={steps.length} data-testid="home-next" />;
}
