import type { CampaignStep, Element, Reward } from "@/data/campaign";

/*
 * Kept apart from the guide data (types only above), so a page that adds up rewards in the browser doesn't download
 * every campaign step's text. `@/data/campaign` re-exports both names.
 */

export interface RewardTotals {
  passivePoints: number;
  spirit: number;
  resistance: Record<Element, number>;
  life: number;
  lifePercent: number;
  manaPercent: number;
  charmSlots: number;
  benches: number;
  /** Steps that carry a choice reward. */
  choices: number;
}

/** Adds up the permanent rewards of the given steps. Pass the ticked steps for a tracker, or every step for the run total. */
export function sumRewards(steps: readonly { rewards?: readonly Reward[]; choice?: CampaignStep["choice"] }[]): RewardTotals {
  const t: RewardTotals = {
    passivePoints: 0,
    spirit: 0,
    resistance: { cold: 0, lightning: 0, fire: 0 },
    life: 0,
    lifePercent: 0,
    manaPercent: 0,
    charmSlots: 0,
    benches: 0,
    choices: 0,
  };
  for (const s of steps) {
    if (s.choice) t.choices += 1;
    for (const r of s.rewards ?? []) {
      switch (r.kind) {
        case "passive-points":
          t.passivePoints += r.amount;
          break;
        case "spirit":
          t.spirit += r.amount;
          break;
        case "resistance":
          t.resistance[r.element] += r.amount;
          break;
        case "life":
          t.life += r.amount;
          break;
        case "life-percent":
          t.lifePercent += r.amount;
          break;
        case "mana-percent":
          t.manaPercent += r.amount;
          break;
        case "charm-slot":
          t.charmSlots += r.amount;
          break;
        case "bench":
          t.benches += 1;
          break;
      }
    }
  }
  return t;
}
