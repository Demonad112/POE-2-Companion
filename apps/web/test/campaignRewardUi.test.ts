import { describe, expect, it } from "vitest";
import { CAMPAIGN_REWARD_TOTALS, campaignActs, sumRewards } from "@/data/campaign";
import { actRewardCount, choiceNote, isRewardStep, rewardLabel, zoneLine } from "@/components/campaign/rewardLabels";

const allSteps = campaignActs.flatMap((a) => a.steps);
const rewardSteps = allSteps.filter(isRewardStep);

describe("campaign reward tracker and badges", () => {
  it("labels every reward kind for its badge", () => {
    expect(rewardLabel({ kind: "passive-points", amount: 2 })).toBe("+2 points");
    expect(rewardLabel({ kind: "spirit", amount: 30 })).toBe("+30 Spirit");
    expect(rewardLabel({ kind: "resistance", element: "cold", amount: 10 })).toBe("+10% Cold Res");
    expect(rewardLabel({ kind: "life", amount: 20 })).toBe("+20 Life");
    expect(rewardLabel({ kind: "life-percent", amount: 5 })).toBe("+5% Life");
    expect(rewardLabel({ kind: "mana-percent", amount: 5 })).toBe("+5% Mana");
    expect(rewardLabel({ kind: "charm-slot", amount: 1 })).toBe("+1 Charm Slot");
    expect(rewardLabel({ kind: "bench", bench: "salvaging" })).toBe("Salvaging Bench");
    expect(rewardLabel({ kind: "bench", bench: "forgemaster" })).toBe("Forgemaster's Bench");
  });

  it("gives every reward step at least one badge or a choice", () => {
    for (const s of rewardSteps) expect((s.rewards?.length ?? 0) + (s.choice ? 1 : 0)).toBeGreaterThan(0);
  });

  it("starts at zero and reaches the run totals when every reward step is ticked", () => {
    const none = sumRewards(allSteps.filter(() => false));
    expect(none.passivePoints).toBe(0);
    expect(none.spirit).toBe(0);
    const all = sumRewards(rewardSteps);
    expect(all).toEqual(CAMPAIGN_REWARD_TOTALS);
    expect(all.passivePoints).toBe(24);
    expect(all.spirit).toBe(100);
  });

  it("counts claimed rewards per act, leaving out the Act 5 and Act 6 route zones", () => {
    const act5 = campaignActs[4];
    const act6 = campaignActs[5];
    expect(actRewardCount(act6, new Set())).toEqual({ claimed: 0, total: 2 });
    expect(actRewardCount(act6, new Set(act6.steps.map((s) => s.id)))).toEqual({ claimed: 2, total: 2 });
    const firstReward = act5.steps.find(isRewardStep)!;
    const firstRoute = act5.steps.find((s) => !isRewardStep(s))!;
    const r = actRewardCount(act5, new Set([firstReward.id, firstRoute.id]));
    expect(r.claimed).toBe(1);
    expect(r.total).toBeLessThan(act5.steps.length);
    const total = campaignActs.reduce((n, a) => n + actRewardCount(a, new Set()).total, 0);
    expect(total).toBe(rewardSteps.length);
  });

  it("ignores ticks on retired 0.x step ids", () => {
    const done = new Set(["campaign-act1-weapon-skill", "campaign-act2-spirit"]);
    expect(sumRewards(allSteps.filter((s) => done.has(s.id))).spirit).toBe(0);
  });

  it("shows the zone with its area level, or Town for a hub", () => {
    expect(zoneLine({ id: "campaign-x", title: "", description: "", why: "", verified: "confirmed", zone: "Clearfell" })).toBe("Clearfell");
    expect(zoneLine({ id: "campaign-x", title: "", description: "", why: "", verified: "confirmed", zone: "Z", areaLevel: 56 })).toBe("Z · Level 56");
    expect(zoneLine({ id: "campaign-x", title: "", description: "", why: "", verified: "confirmed", zone: "Z", town: true })).toBe("Z · Town");
    expect(zoneLine({ id: "campaign-x", title: "", description: "", why: "", verified: "confirmed" })).toBeUndefined();
  });

  it("says where to change a choice, that a checked one is permanent, or to check a disputed one in game", () => {
    for (const s of allSteps) {
      if (!s.choice) continue;
      const note = choiceNote(s.choice);
      expect(note).not.toMatch(/irreversible|lock/i);
      if (s.choice.changeable === "yes") expect(note).toMatch(/^You can change this later (on|at) the /);
      else if (s.choice.changeable === "no") expect(note).toBe("You can't change this later, so pick with care.");
      else expect(note).toMatch(/Check in game/);
    }
    expect(choiceNote({ options: [], changeable: "unverified" })).toMatch(/Check in game/);
    expect(choiceNote({ options: [], changeable: "yes", changeWhere: "Passive Skill screen" })).toBe(
      "You can change this later on the Passive Skill screen.",
    );
    expect(choiceNote({ options: [], changeable: "yes", changeWhere: "the Relic Altar" })).toBe("You can change this later at the Relic Altar.");
  });
});
