import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { atlasClusters, memoryForks } from "@/data/atlasTree";
import { farmingStrategies } from "@/data/strategies";
import { strategyNames } from "@/lib/homeStats";
import { progressTotals } from "@/lib/stepSummary";
import { isShown } from "@/lib/visibleRows";

describe("home module counts", () => {
  it("uses the Atlas unit the tracker divides by", () => {
    const { atlasIds, atlasTotal } = progressTotals();
    expect(atlasIds).toEqual([...atlasClusters, ...memoryForks].filter(isShown).map((n) => n.id));
    expect(atlasTotal).toBe(atlasIds.length);
  });

  it("names every strategy a pin can point at", () => {
    const names = strategyNames();
    farmingStrategies.forEach((s) => expect(names[s.id]).toBe(s.name));
  });

  it("types no count into the home page", () => {
    const page = readFileSync(fileURLToPath(new URL("../src/app/page.tsx", import.meta.url)), "utf8");
    expect(page).not.toMatch(/\b\d+\s*(?:\/\s*\d+\s*)?(?:steps?|strateg|pinnacle|bosses|meta builds?|Atlas nodes?)\b/i);
  });
});
