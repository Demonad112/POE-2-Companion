import { describe, expect, it } from "vitest";
import { areaLevel, planWaystones, tierBand } from "@/lib/waystonePlan";
import { nextIncompleteStep, orderedSteps } from "@/lib/roadmapOrder";

describe("planWaystones", () => {
  it("starts a fresh character on T1 with nothing to buy yet", () => {
    const p = planWaystones(0);
    expect(p.nextTier).toBe(1);
    expect(p.nextAreaLevel).toBe(65);
    expect(p.doryaniSells).toBeNull();
    expect(p.reforge).toBeNull();
    expect(p.nextGate?.tier).toBe(5);
  });

  it("sells one tier below the highest completed and points at the next gate", () => {
    const p = planWaystones(7);
    expect(p.doryaniSells).toBe(6);
    expect(p.reforge).toBe("3× T7 → 1× T8 at the Forgemaster's Bench");
    expect(p.nextGate?.tier).toBe(10);
    expect(p.gatesPassed.map((g) => g.tier)).toEqual([5]);
    expect(p.backups).toEqual(["a few T5 (buy from Doryani)"]);
  });

  it("never plans past T15 and never reforges out of it", () => {
    const p = planWaystones(15);
    expect(p.nextTier).toBe(15);
    expect(p.reforge).toBeNull();
    expect(p.nextGate).toBeNull();
    expect(planWaystones(16).nextTier).toBe(15);
  });

  it("clamps junk input", () => {
    expect(planWaystones(-3).highest).toBe(0);
    expect(planWaystones(99).highest).toBe(16);
  });
});

describe("tier helpers", () => {
  it("maps tiers to area level and colour band", () => {
    expect(areaLevel(15)).toBe(79);
    expect(areaLevel(16)).toBe(80);
    expect(tierBand(5)).toBe("white");
    expect(tierBand(6)).toBe("yellow");
    expect(tierBand(11)).toBe("red");
    expect(tierBand(16)).toBe("corrupted");
  });
});

describe("nextIncompleteStep", () => {
  it("returns the first unticked step in play order", () => {
    expect(nextIncompleteStep([])?.id).toBe(orderedSteps[0].id);
    expect(nextIncompleteStep([orderedSteps[0].id])?.id).toBe(orderedSteps[1].id);
    expect(nextIncompleteStep(orderedSteps.map((s) => s.id))).toBeNull();
  });
});

// CL3, CL7: the planner's rolling advice restates the Waystone engine step, so the two can't disagree, and it uses
// the step's words rather than shorthand a new player has to look up.
describe("rolling advice", () => {
  const engine = orderedSteps.find((s) => s.id === "step-waystone-engine")!;
  const rolling = Array.from({ length: 17 }, (_, t) => planWaystones(t).rolling);

  it("says what the step says: alchemy from T6 and stop at 5 modifiers", () => {
    expect(engine.actionItems).toContain("Alchemy your Waystones from T6 and stop at 5 modifiers: a 6th leaves the map without a revive");
    for (const t of [5, 6, 10, 11, 15]) expect(planWaystones(t).rolling, `T${t}`).toContain("stop at 5 modifiers");
    expect(planWaystones(4).rolling).toContain("Transmute");
  });

  it("never advises more than 5 modifiers or magic stones from T6", () => {
    for (const text of rolling) {
      expect(text).not.toMatch(/6 mods|Exalt|zero revives/);
      expect(text).not.toMatch(/\bAlch\b|red maps|sustain|3→1 bench/);
    }
    expect(planWaystones(7).rolling).not.toMatch(/Magic on normal/);
  });
});
