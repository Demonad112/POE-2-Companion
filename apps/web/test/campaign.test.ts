import { describe, expect, it } from "vitest";
import {
  CAMPAIGN_REWARD_TOTALS,
  CAMPAIGN_STEP_IDS,
  RETIRED_STEP_IDS,
  campaignActs,
  isPermanentReward,
  sumRewards,
} from "@/data/campaign";
import { parsePersisted } from "@/lib/storage";

const allSteps = campaignActs.flatMap((a) => a.steps);

describe("campaign data", () => {
  it("has Acts 1-6, with Acts 5-6 new in 1.0", () => {
    expect(campaignActs.map((a) => a.act)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const a of campaignActs.slice(4)) expect(a.newIn).toBe("1.0");
    for (const a of campaignActs.slice(0, 4)) expect(a.newIn).toBeUndefined();
  });

  it("adds up to the 1.0 run totals: 24 weapon set points and 100 Spirit", () => {
    expect(CAMPAIGN_REWARD_TOTALS).toEqual({
      passivePoints: 24,
      spirit: 100,
      resistance: { cold: 10, lightning: 10, fire: 10 },
      life: 20,
      lifePercent: 5,
      manaPercent: 5,
      charmSlots: 1,
      benches: 2,
      choices: 5,
    });
  });

  it("has 26 permanent reward rows, 4 weapon set points per act, and Spirit 30/30/40 in Acts 1, 3 and 5", () => {
    expect(allSteps.filter(isPermanentReward)).toHaveLength(26);
    for (const a of campaignActs) expect(sumRewards(a.steps).passivePoints).toBe(4);
    expect(campaignActs.map((a) => sumRewards(a.steps).spirit)).toEqual([30, 0, 30, 0, 40, 0]);
  });

  it("lists the 18 Act 5 zones with area levels 54 to 60, all with waypoints except the Slums", () => {
    const act5 = campaignActs[4].steps;
    expect(act5).toHaveLength(18);
    for (const s of act5) {
      expect(s.zone).toBeTruthy();
      if (s.town) expect(s.areaLevel).toBeUndefined();
      else expect(s.areaLevel).toBeGreaterThanOrEqual(54);
      expect(s.areaLevel ?? 60).toBeLessThanOrEqual(60);
      expect(s.waypoint).toBe(s.zone !== "Slums of Theopolis");
    }
    const detours = act5.filter((s) => s.tier === "detour").map((s) => s.zone);
    expect(detours).toEqual(["The Grand Arena", "Blighted Crypt", "Den of Pleasure"]);
  });

  it("marks a row confirmed only when two or more sources back it, and keeps a source and as-of patch on every act", () => {
    for (const a of campaignActs) {
      expect(a.source.asOfPatch).toBe("1.0");
      expect(a.levelTarget).toBeUndefined();
      for (const s of a.steps) {
        if (s.verified === "confirmed") expect(s.sources?.length ?? 0).toBeGreaterThanOrEqual(2);
      }
    }
    // Bench unlocks have no 1.0 source yet.
    expect(allSteps.filter((s) => s.rewards?.some((r) => r.kind === "bench")).map((s) => s.verified)).toEqual(["unverified", "unverified"]);
  });

  it("does not show the dropped 0.x claims: no irreversible choices, no Expedition boons", () => {
    const text = JSON.stringify(campaignActs).toLowerCase();
    expect(text).not.toContain("irreversible");
    expect(text).not.toContain("expedition");
    expect(text).not.toContain("flask mana recovery");
    for (const s of allSteps) if (s.choice) expect(s.choice.options.length).toBeGreaterThanOrEqual(2);
  });

  it("derives checkpoint cards from rewards and leaves level targets out", () => {
    for (const a of campaignActs) {
      expect(a.checkpoints.map((c) => c.kind)).toEqual(["level", "resistance", "spirit"]);
      expect(a.checkpoints[0].text).toBeUndefined();
    }
    expect(campaignActs[0].checkpoints[1].text).toBe("+10% Cold Resistance");
    expect(campaignActs[4].checkpoints[2].text).toContain("+40 Spirit");
  });

  it("uses unique campaign- prefixed step ids and never reuses a retired one", () => {
    expect(new Set(CAMPAIGN_STEP_IDS).size).toBe(CAMPAIGN_STEP_IDS.length);
    for (const id of CAMPAIGN_STEP_IDS) expect(id.startsWith("campaign-")).toBe(true);
    for (const id of RETIRED_STEP_IDS) expect(CAMPAIGN_STEP_IDS).not.toContain(id);
    // Kept from 0.x so existing ticks still count.
    expect(CAMPAIGN_STEP_IDS).toContain("campaign-act3-reforge-bench");
  });

  it("salvages stored campaign progress", () => {
    const s = parsePersisted(JSON.stringify({ campaign: { doneStepIds: ["campaign-x", 5] } }));
    expect(s.campaign?.doneStepIds).toEqual(["campaign-x"]);
  });
});
