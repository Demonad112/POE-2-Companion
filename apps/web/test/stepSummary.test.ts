import { describe, expect, it } from "vitest";
import { orderedSteps } from "@/lib/roadmapOrder";
import { progressTotals, stepSummaries } from "@/lib/stepSummary";
import { atlasClusters, memoryForks } from "@/data/atlasTree";
import { benchmarkGates } from "@/data/benchmarks";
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
