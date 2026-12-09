"use client";

import Link from "next/link";
import { NextStepCard } from "@/components/checklist/NextStepCard";
import { usePrefs } from "@/hooks/usePrefs";
import type { StepSummary } from "@/lib/stepSummary";

/**
 * The home "next step", fed by the saved stage. New and campaign players get a pointer to their page
 * (the campaign steps themselves land with the Campaign page); everyone else keeps the endgame step.
 */
export function StageNextStep({ steps }: { steps: StepSummary[] }) {
  const { playerStage, currentAct } = usePrefs();
  if (playerStage === "new") {
    return (
      <section className="card h-full p-6">
        <h2 className="font-semibold text-ink">Your next step</h2>
        <p className="mt-1 text-sm text-ink-dim">Pick a class, pick an easy build, set up a loot filter.</p>
        <Link href="/start" className="btn btn-primary mt-4 inline-flex">Open Start here</Link>
      </section>
    );
  }
  if (playerStage === "campaign") {
    return (
      <section className="card h-full p-6">
        <h2 className="font-semibold text-ink">Your next step</h2>
        <p className="mt-1 text-sm text-ink-dim">
          {currentAct ? `Act ${currentAct} checklist.` : "Open the campaign checklist for your act."}
        </p>
        <Link href="/campaign" className="btn btn-primary mt-4 inline-flex">Open Campaign</Link>
      </section>
    );
  }
  return <NextStepCard steps={steps} />;
}
