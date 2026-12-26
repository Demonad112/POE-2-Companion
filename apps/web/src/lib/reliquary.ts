/** Campaign Reliquary: what a card prints once bonuses are picked, and the shape of the fan. Pure and light. */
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

/** The mockup's fan, for small hands. */
const STEP_DEG = 3.4;
const STEP_DEG_FEW = 4.8;
const DROP_PER_CARD = 0.0156;
/** The most the outermost cards tilt and drop, however many there are. Drop is a share of the card's width. */
export const FAN_MAX_TILT = 11;
export const FAN_MAX_DROP = 0.15;

/** Tilt (degrees) and drop (share of the card's width) of each card in a fan of `count`, left to right. */
export function fanLayout(count: number): { rot: number; drop: number }[] {
  if (count < 2) return count === 1 ? [{ rot: 0, drop: 0 }] : [];
  const mid = (count - 1) / 2;
  const tilt = Math.min((count > 4 ? STEP_DEG : STEP_DEG_FEW) * mid, FAN_MAX_TILT);
  const drop = Math.min(DROP_PER_CARD * mid * mid, FAN_MAX_DROP);
  const round = (n: number) => Math.round(n * 1000) / 1000 || 0;
  return Array.from({ length: count }, (_, i) => {
    const at = (i - mid) / mid;
    return { rot: round(at * tilt), drop: round(at * at * drop) };
  });
}
