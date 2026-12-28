import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { OneZeroChangesPanel } from "@/components/checklist/PatchChangesPanel";
import { atlasClusters } from "@/data/atlasTree";
import { benchmarkGates } from "@/data/benchmarks";
import { biomes } from "@/data/biomes";
import { commonMistakes } from "@/data/commonMistakes";
import { currencyMilestones } from "@/data/currencyMilestones";
import { patchDeltas } from "@/data/endgameUpdate";
import { primerFacts, tierBreakpoints } from "@/data/mechanicsPrimer";
import { farmingStrategies } from "@/data/strategies";
import { pinnacleBosses } from "@/data/bosses";
import { glossary } from "@/data/glossary";
import { roadmapSteps } from "@/data/roadmap";
import { orderedSteps } from "@/lib/roadmapOrder";
import { searchIndex } from "@/lib/searchIndex";
import { isShown } from "@/lib/visibleRows";
import { WAYSTONE_GATES } from "@/lib/waystonePlan";

const shownIds = new Set(orderedSteps.map((s) => s.id));

describe("batch 7: roadmap and bosses rest on 1.0", () => {
  it("shows no roadmap step or boss whose source is only 0.5.x", () => {
    for (const row of [...roadmapSteps, ...pinnacleBosses].filter(isShown)) {
      expect(row.source.asOfPatch, row.id).toMatch(/^1\.0/);
    }
  });

  it("shows no other guide row whose source is only 0.5.x", () => {
    const rows = [
      ...benchmarkGates, ...primerFacts, ...atlasClusters, ...commonMistakes, ...biomes, ...currencyMilestones,
      ...patchDeltas, ...farmingStrategies, ...tierBreakpoints.map((r) => ({ ...r, id: r.tier })),
    ];
    for (const row of rows.filter(isShown)) expect(row.source.asOfPatch, row.id).toMatch(/^1\.0/);
  });

  it("doesn't tell the player that notes on the Checklist still describe 0.5.5", () => {
    expect(renderToStaticMarkup(createElement(OneZeroChangesPanel))).not.toMatch(/notes below/);
  });

  it("links the glossary, the planner and the gates only to shown steps", () => {
    for (const g of glossary) if (g.seeStepId) expect(shownIds.has(g.seeStepId), g.term).toBe(true);
    for (const g of WAYSTONE_GATES) expect(shownIds.has(g.stepId), `T${g.tier}`).toBe(true);
    for (const g of benchmarkGates) if (g.appliesBeforeStepId) expect(shownIds.has(g.appliesBeforeStepId), g.id).toBe(true);
  });

  it("keeps hidden bosses out of search", () => {
    const hidden = pinnacleBosses.filter((b) => !isShown(b)).map((b) => b.id);
    expect(hidden).toEqual(["atziri-vaal-temple"]);
    const ids = searchIndex.map((e) => e.id);
    for (const id of hidden) expect(ids).not.toContain(id);
  });

  it("uses the 1.0 boss keys", () => {
    const cost = (id: string) => pinnacleBosses.find((b) => b.id === id)!.fragmentCost.map((f) => f.itemName);
    expect(cost("xesht")).toEqual(["Breachlord Sac"]);
    expect(cost("kulemak")).toEqual(["Kulemak's Invitation"]);
    expect(cost("tangmazu")).toEqual(["Raven's Reflection"]);
    expect(JSON.stringify(pinnacleBosses.filter(isShown))).not.toMatch(/300 Breach Splinters|Raven Staff|~7M HP/);
  });
});
