/** The Reliquary's binder: which act the player is in, which card is next, and which ones they walked past. Pure. */
import { RELIQUARY_CARDS, type ReliquaryCardData } from "@/data/reliquary";
import { BENCH_IDS, campaignNext } from "@/lib/campaignNext";
import { cardFace, pickedOptions } from "@/lib/reliquary";
import { reliquaryTotals } from "@/lib/reliquaryTotals";
import type { Picks } from "@/lib/types";

export type Act = ReliquaryCardData["act"];
export const ACTS: readonly Act[] = [1, 2, 3, 4, 5, 6];

export const actCards = (act: Act): ReliquaryCardData[] => RELIQUARY_CARDS.filter((c) => c.act === act);
export const actDone = (act: Act, lit: ReadonlySet<string>): boolean => actCards(act).every((c) => lit.has(c.id));

export interface BinderState {
  /** The act the player is in: the furthest one with a claimed card, or the one after it once that act is complete. */
  now: Act;
  /** Unclaimed cards from earlier acts, in play order. */
  missed: ReliquaryCardData[];
  /** The card to go for: the first unclaimed one in this act, then the missed ones. Null when all 26 are claimed. */
  next: ReliquaryCardData | null;
}

export function binderState(lit: ReadonlySet<string>): BinderState {
  const rule = campaignNext([...RELIQUARY_CARDS.map((c) => c.id), ...BENCH_IDS], lit);
  const missed = RELIQUARY_CARDS.filter((c) => rule.missedIds.includes(c.id));
  // Benches have no card: when the rule is on one, the Reliquary goes to the first missed card.
  return { now: rule.now as Act, missed, next: RELIQUARY_CARDS.find((c) => c.id === rule.nextId) ?? missed[0] ?? null };
}

/** How many of the card's picks are still open. 0 for a card without a pick. */
export function openPicks(card: ReliquaryCardData, picks?: readonly (number | null)[]): number {
  return (card.choices?.length ?? 0) - pickedOptions(card, picks).length;
}

/** The reward line on a small card: "+2 points", "+10% Fire Res", "Bonus picked". The card's own page has it in full. */
export function shortReward(card: ReliquaryCardData, picks?: readonly (number | null)[]): string {
  if (!card.rewards) return openPicks(card, picks) === 0 ? (card.choices!.length > 1 ? "Bonuses picked" : "Bonus picked") : card.reward;
  return card.reward.replace("weapon set points", "points").replace("Resistance", "Res").replace("maximum ", "");
}

/** The headline beside the next card: what it gives, or the bonus picked on a card that gives nothing else. */
export function leadReward(card: ReliquaryCardData, picks?: readonly (number | null)[]): string {
  return card.rewards ? card.reward : cardFace(card, picks).reward;
}

/** What claiming `card` changes, for the line beside Undo: "Spirit 30 to 60". Falls back to the reward itself. */
export function claimChange(card: ReliquaryCardData, before: ReadonlySet<string>, picks: Picks): string {
  const from = reliquaryTotals(before, {});
  const to = reliquaryTotals(new Set([...before, card.id]), {});
  if (to.spirit !== from.spirit) return `Spirit ${from.spirit} to ${to.spirit}`;
  if (to.points !== from.points) return `Weapon set points ${from.points} to ${to.points}`;
  return cardFace(card, picks[card.id]).reward;
}

/** Everything an act's cards give, in one line: "+4 points, +30 Spirit, +10% Fire Res, 1 bonus pick". */
export function actGains(act: Act): string {
  const cards = actCards(act);
  const t = reliquaryTotals(new Set(cards.map((c) => c.id)), {});
  const single = cards.filter((c) => c.rewards && !["points", "spirit"].includes(c.icon)).map((c) => shortReward(c));
  const picks = cards.filter((c) => !c.rewards).length;
  return [
    t.points ? `+${t.points} points` : "",
    t.spirit ? `+${t.spirit} Spirit` : "",
    ...single,
    picks ? `${picks} bonus ${picks === 1 ? "pick" : "picks"}` : "",
  ].filter(Boolean).join(", ");
}
