import type { CampaignAct, CampaignStep, Element, Reward, RewardChoice } from "@/data/campaign";

/** Display text for the campaign reward badges and tracker. Rendering only: the sums live in `sumRewards()`. */

export const ELEMENT_NAME: Record<Element, string> = { cold: "Cold", lightning: "Lightning", fire: "Fire" };

const BENCH_NAME = { salvaging: "Salvaging Bench", forgemaster: "Forgemaster's Bench" } as const;

/** Short badge text for one reward, e.g. "+2 points", "+30 Spirit", "+10% Cold Res". */
export function rewardLabel(r: Reward): string {
  switch (r.kind) {
    case "passive-points":
      return `+${r.amount} ${r.amount === 1 ? "point" : "points"}`;
    case "spirit":
      return `+${r.amount} Spirit`;
    case "resistance":
      return `+${r.amount}% ${ELEMENT_NAME[r.element]} Res`;
    case "life":
      return `+${r.amount} Life`;
    case "life-percent":
      return `+${r.amount}% Life`;
    case "mana-percent":
      return `+${r.amount}% Mana`;
    case "charm-slot":
      return `+${r.amount} Charm ${r.amount === 1 ? "Slot" : "Slots"}`;
    case "bench":
      return BENCH_NAME[r.bench];
  }
}

/** A step that grants something permanent: a stat, a choice bonus or a bench unlock. Route-only steps are not. */
export const isRewardStep = (s: CampaignStep): boolean => Boolean(s.choice) || (s.rewards?.length ?? 0) > 0;

/** Reward steps claimed in one act, for the act picker. */
export function actRewardCount(act: CampaignAct, done: ReadonlySet<string>): { claimed: number; total: number } {
  const steps = act.steps.filter(isRewardStep);
  return { claimed: steps.filter((s) => done.has(s.id)).length, total: steps.length };
}

/** Where the step happens: "Clearfell", "The Mausoleum · Level 56", "Town". */
export function zoneLine(s: CampaignStep): string | undefined {
  if (!s.zone) return undefined;
  const parts = [s.zone];
  if (s.town) parts.push("Town");
  else if (s.areaLevel !== undefined) parts.push(`Level ${s.areaLevel}`);
  return parts.join(" · ");
}

/** What the player can do about a choice later: where to change it, that it is permanent, or to check in game. */
export function choiceNote(c: RewardChoice): string {
  if (c.changeable === "no") return "You can't change this later, so pick with care.";
  if (c.changeable === "yes") {
    const raw = c.changeWhere ?? "Passive Skill screen";
    const where = raw.startsWith("the ") ? raw : `the ${raw}`;
    return `You can change this later ${/screen$/i.test(where) ? "on" : "at"} ${where}.`;
  }
  return "Guides disagree on whether this can be changed later. Check in game before you rely on swapping.";
}
