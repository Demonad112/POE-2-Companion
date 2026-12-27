import { describe, expect, it } from "vitest";
import { orderedSteps } from "@/lib/roadmapOrder";
import { campaignStepRefs, progressTotals, stepSummaries } from "@/lib/stepSummary";
import { atlasClusters, memoryForks } from "@/data/atlasTree";
import { benchmarkGates } from "@/data/benchmarks";
import { REWARD_STEP_COUNTS, campaignActs, isRewardStep } from "@/data/campaign";
import { nextStep } from "@/lib/nextStep";
import { commonMistakes } from "@/data/commonMistakes";
import { isShown } from "@/lib/visibleRows";

describe("stepSummaries", () => {
  it("keeps every step, in play order, with the same action items", () => {
    // Action-item progress is stored by `stepId::index`, so the home card must
    // see exactly the ids and item order the checklist does.
    const summaries = stepSummaries();
    expect(summaries.map((s) => s.id)).toEqual(orderedSteps.map((s) => s.id));
    summaries.forEach((s, i) => expect(s.actionItems).toEqual(orderedSteps[i]!.actionItems ?? []));
  });

  it("resolves every shown gate and mistake a step names", () => {
    const shownGates = new Set(benchmarkGates.filter(isShown).map((g) => g.id));
    const shownMistakes = new Set(commonMistakes.filter(isShown).map((m) => m.id));
    const summaries = stepSummaries();
    orderedSteps.forEach((step, i) => {
      expect(summaries[i]!.gates.map((g) => g.id).sort()).toEqual([...(step.benchmarkGateIds ?? [])].filter((id) => shownGates.has(id)).sort());
      expect(summaries[i]!.avoid.map((m) => m.id).sort()).toEqual([...(step.relatedMistakeIds ?? [])].filter((id) => shownMistakes.has(id)).sort());
    });
  });

  it("counts the same Atlas total the Atlas progress hook does", () => {
    expect(progressTotals().atlasTotal).toBe([...atlasClusters, ...memoryForks].filter(isShown).length);
  });
});

describe("campaignStepRefs", () => {
  it("lists the rewards only, not the optional Act 5 and Act 6 route zones", () => {
    const ids = campaignStepRefs().map((s) => s.id);
    expect(ids).toHaveLength(REWARD_STEP_COUNTS.permanent + REWARD_STEP_COUNTS.bench);
    expect(ids).toContain("campaign-a5-cisterns");
    expect(ids).not.toContain("campaign-a5-slums");
  });

  it("sends a player with every reward claimed on to the Checklist, whatever route zones are left", () => {
    const claimed = campaignActs.flatMap((a) => a.steps).filter(isRewardStep).map((s) => s.id);
    const checklist = [{ id: "step-one", title: "One" }];
    const next = nextStep({ campaign: campaignStepRefs(), checklist, campaignDone: claimed, checklistDone: [] });
    expect(next?.step.id).toBe("step-one");
  });
});
