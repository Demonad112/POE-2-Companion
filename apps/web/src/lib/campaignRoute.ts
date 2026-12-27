/** The Campaign page's route: which act and reward the player is at, and the state of each of the 28 rewards. Pure. */
import { campaignActs, isRewardStep } from "@/data/campaign";
import { campaignNext } from "@/lib/campaignNext";

export type RewardState = "claimed" | "next" | "missed" | "open";

export interface RouteAct {
  act: number;
  title: string;
  /** "done": every reward claimed. "past": the player has moved on and left some behind. */
  state: "done" | "past" | "now" | "ahead";
  claimed: number;
  missed: number;
  steps: { id: string; state: RewardState }[];
}

export interface CampaignRoute {
  now: number;
  nextId: string | null;
  missedIds: string[];
  claimed: number;
  total: number;
  acts: RouteAct[];
}

const ACTS = campaignActs.map((a) => ({ act: a.act, title: a.title, ids: a.steps.filter(isRewardStep).map((s) => s.id) }));
const IDS = ACTS.flatMap((a) => a.ids);

export function campaignRoute(done: ReadonlySet<string>): CampaignRoute {
  const rule = campaignNext(IDS, done);
  const missed = new Set(rule.missedIds);
  const stateOf = (id: string): RewardState => (done.has(id) ? "claimed" : id === rule.nextId ? "next" : missed.has(id) ? "missed" : "open");
  const acts = ACTS.map(({ act, title, ids }): RouteAct => {
    const claimed = ids.filter((id) => done.has(id)).length;
    return {
      act,
      title,
      state: claimed === ids.length ? "done" : act < rule.now ? "past" : act === rule.now ? "now" : "ahead",
      claimed,
      missed: ids.filter((id) => missed.has(id)).length,
      steps: ids.map((id) => ({ id, state: stateOf(id) })),
    };
  });
  return { ...rule, claimed: IDS.filter((id) => done.has(id)).length, total: IDS.length, acts };
}

/** The act to open on: the next reward's. A player who has claimed nothing gets the act they last looked at. */
export function openingAct(route: CampaignRoute, saved: number | null): number {
  if (route.claimed === 0) return saved ?? 1;
  return route.acts.find((a) => a.steps.some((s) => s.id === route.nextId))?.act ?? route.now;
}
