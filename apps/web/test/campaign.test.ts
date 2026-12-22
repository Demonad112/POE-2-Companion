import { describe, expect, it } from "vitest";
import {
  CAMPAIGN_REWARD_TOTALS,
  CAMPAIGN_STEP_IDS,
  RESISTANCE_PENALTY,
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
    const benches = allSteps.filter((s) => s.rewards?.some((r) => r.kind === "bench"));
    expect(benches.map((s) => [s.id, s.verified])).toEqual([
      ["campaign-a1-salvaging-bench", "confirmed"],
      ["campaign-act3-reforge-bench", "confirmed"],
    ]);
  });

  it("calls the Act 3 bench the Forgemaster's Bench under its old progress id", () => {
    const bench = allSteps.find((s) => s.id === "campaign-act3-reforge-bench")!;
    expect(bench.title).toBe("Unlock the Forgemaster's Bench");
    expect(bench.rewards).toEqual([{ kind: "bench", bench: "forgemaster" }]);
    expect(bench.sources?.length).toBeGreaterThanOrEqual(2);
    // "Reforging Bench" is Varric's league bench in 1.0, so no campaign row may call the Act 3 bench that.
    for (const s of allSteps) expect(s.title).not.toMatch(/Reforging Bench/);
  });

  it("lists the Act 6 route in order, confirmed by poe2db and ConquestCapped, with the dreams before Oriana and Doryani last", () => {
    const act6 = campaignActs[5].steps;
    expect(act6.map((s) => s.zone)).toEqual([
      "Corrupted Expanse",
      "Asala's Dream",
      "Doryani's Dream",
      "Tavakai's Dream",
      "Oriana's Dream",
      "Domain of the Beast",
      "Nexus of Nightmare",
      "The Ziggurat Refuge",
    ]);
    expect(act6.map((s) => s.areaLevel)).toEqual([61, 61, 61, 61, 63, 64, 64, undefined]);
    for (const s of act6) {
      expect(s.verified, s.id).toBe("confirmed");
      // Doryani's hand-in is in town, so it rests on the reward guides and not on a poe2db zone page.
      if (s.id !== "campaign-a6-doryani") expect(s.sources, s.id).toEqual(expect.arrayContaining(["poe2db", "ConquestCapped"]));
    }
    expect(JSON.stringify(campaignActs[5].tips)).not.toContain("filled after a live run");
    expect(campaignActs[5].tips?.join(" ")).toContain("any order");
  });

  it("marks the Halls of the Dead tattoos permanent from the in-game check", () => {
    const tattoos = allSteps.find((s) => s.id === "campaign-a4-tattoos")!;
    expect(tattoos.choice?.changeable).toBe("no");
    expect(tattoos.verified).toBe("confirmed");
    expect(tattoos.sources).toContain("In-game check (Dec 16, 2026)");
    expect(tattoos.tips?.[0]).toMatch(/^Take the resistance/);
  });

  it("has no disputed reward swaps left", () => {
    const unresolved = allSteps.filter((step) => step.choice?.changeable === "unverified");
    expect(unresolved.map((step) => step.id)).toEqual([]);
  });

  it("drops elemental resistance 10% per new act and shows it on each act's resistance card", () => {
    expect(campaignActs.map((a) => a.resistancePenalty)).toEqual([0, 10, 20, 30, 40, 50]);
    expect(RESISTANCE_PENALTY.endgame).toBe(60);
    expect(RESISTANCE_PENALTY.endgameAreaLevel).toBe(65);
    expect(campaignActs[0].checkpoints[1].text).toContain("No resistance penalty in Act 1");
    expect(campaignActs[0].checkpoints[1].text).toContain("chaos has none");
    expect(campaignActs[2].checkpoints[1].text).toContain("drop 10% when you enter Act 3 (-20% in all)");
    expect(campaignActs[5].checkpoints[1].text).toContain("-50% in all");
    expect(campaignActs[5].steps.at(-1)?.tips?.join(" ")).toContain("-60%");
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
    expect(campaignActs[0].checkpoints[1].text).toContain("Reward: +10% Cold Resistance.");
    expect(campaignActs[1].checkpoints[1].text).toContain("Reward: +10% Lightning Resistance.");
    expect(campaignActs[3].checkpoints[1].text).toContain("No resistance reward this act.");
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
