import { benchmarkGates } from "@/data/benchmarks";
import { commonMistakes } from "@/data/commonMistakes";
import { atlasClusters, memoryForks } from "@/data/atlasTree";
import { campaignActs, isRewardStep } from "@/data/campaign";
import { ROADMAP_PHASE_LABELS } from "@/lib/constants";
import type { HomeStep } from "@/lib/homeNext";
import type { StepRef } from "@/lib/nextStep";
import { orderedSteps } from "@/lib/roadmapOrder";
import { isShown } from "@/lib/visibleRows";

/**
 * Just what "Up next" and the progress cards render, derived from the guide
 * data at build time by the server components that use it. Passing this as
 * props keeps the full roadmap, Atlas and mistake data out of the client
 * bundle of pages that only ever show one step of it — and since it is derived,
 * not hand-copied, it cannot drift from the guide.
 */
export interface StepSummary {
  id: string;
  phaseLabel: string;
  title: string;
  description: string;
  actionItems: string[];
  gates: { id: string; label: string; hard: boolean }[];
  avoid: { id: string; title: string }[];
}

export function stepSummaries(): StepSummary[] {
  return orderedSteps.map((step) => ({
    id: step.id,
    phaseLabel: ROADMAP_PHASE_LABELS[step.phase] ?? step.phase,
    title: step.title,
    description: step.why ?? step.description,
    actionItems: step.actionItems ?? [],
    gates: benchmarkGates
      .filter((g) => isShown(g) && step.benchmarkGateIds?.includes(g.id))
      .map((g) => ({ id: g.id, label: g.label, hard: g.severity === "hard-gate" })),
    avoid: commonMistakes
      .filter((m) => isShown(m) && step.relatedMistakeIds?.includes(m.id))
      .map((m) => ({ id: m.id, title: m.title })),
  }));
}

/** Every Campaign reward in play order, as Home's Campaign card needs it: ids and titles only. The optional route zones are left out. */
export function campaignStepRefs(): StepRef[] {
  return campaignActs.flatMap((a) => a.steps.filter(isRewardStep).map(({ id, title }) => ({ id, title })));
}

/** A reward's title without the zone at either end of it, for a place that names the zone beside it. */
function titleWithoutZone(title: string, zone: string): string {
  const name = zone.replace(/^The /, "");
  const short = title.replace(new RegExp(`^(The )?${name}: `), "").replace(new RegExp(` (in|at) (the )?${name}$`, "i"), "");
  return short.charAt(0).toUpperCase() + short.slice(1);
}

/** Every Campaign reward in play order, with the place and the reason Home's next-step panel shows. */
export function campaignHomeSteps(): HomeStep[] {
  return campaignActs.flatMap((a) =>
    a.steps.filter(isRewardStep).map(({ id, title, zone, why }) => ({
      id,
      title: zone ? titleWithoutZone(title, zone) : title,
      why: why ?? "",
      group: zone ? `Act ${a.act}, ${zone}` : `Act ${a.act}`,
    })),
  );
}

/** The Checklist, the same way. */
export function checklistHomeSteps(): HomeStep[] {
  return stepSummaries().map(({ id, title, description, phaseLabel }) => ({ id, title, why: description, group: phaseLabel }));
}

/** Totals the home progress card and tool cards divide by. */
export function progressTotals() {
  const atlasIds = [...atlasClusters, ...memoryForks].filter(isShown).map((n) => n.id);
  return {
    stepIds: orderedSteps.map((s) => s.id),
    atlasIds,
    atlasTotal: atlasIds.length,
  };
}
