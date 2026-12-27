/** Campaign Reliquary: what a card prints once bonuses are picked, and which are claimed. Pure and light. */
import { RELIQUARY_CARDS, type ReliquaryCardData } from "@/data/reliquary";

/** "30% increased Charm Charges gained" becomes "+30% Charm Charges gained". */
const shortOption = (option: string): string => option.replace(/^(\d+%) increased /, "+$1 ");

/** Tighter still, for three tattoos on one card: "+5 Dex", "+5% Cold". */
const tattooText = (option: string): string =>
  option.replace(/ Resistance$/, "").replace("Dexterity", "Dex").replace("Intelligence", "Int").replace("Strength", "Str");

/** "+30%" from "+30% Stun Threshold", "Kaom" from "Kaom's Lesson". */
const pickStat = (text: string): string | undefined => text.match(/^\+\d+%?/)?.[0] ?? text.match(/^(\w+)'s /)?.[1];

/** The full text of each picked option, in order. A saved pick that doesn't exist (any more) counts as not picked. */
export function pickedOptions(card: ReliquaryCardData, picks: readonly (number | null)[] = []): string[] {
  return (card.choices ?? []).flatMap(({ options }, i) => options[picks[i] ?? -1] ?? []);
}

/** The value and the reward line a card prints, with the pick in them once there is one. */
export function cardFace(card: ReliquaryCardData, picks?: readonly (number | null)[]): { stat: string; reward: string } {
  const n = card.choices?.length ?? 0;
  const chosen = pickedOptions(card, picks);
  if (n > 1 && chosen.length > 0) return { stat: `${chosen.length}/${n}`, reward: chosen.map(tattooText).join(", ") };
  const pick = chosen[0] === undefined ? undefined : shortOption(chosen[0]);
  if (card.rewards) return { stat: card.stat, reward: n > 0 ? `${card.reward}, ${pick ?? "choose a bonus"}` : card.reward };
  return pick === undefined ? { stat: card.stat, reward: card.reward } : { stat: pickStat(pick) ?? card.stat, reward: pick };
}

/** The lit cards in the order they were ticked, newest last, as a fan is dealt. */
export function litCards(lit: ReadonlySet<string>): ReliquaryCardData[] {
  const byId = new Map(RELIQUARY_CARDS.map((c) => [c.id, c]));
  return [...lit].flatMap((id) => byId.get(id) ?? []);
}
