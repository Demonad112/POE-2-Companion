import { ELEMENT_NAME, RELIQUARY_CARDS, type CardIcon } from "@/data/reliquary";
import type { Element } from "@/data/campaign";
import { pickedOptions } from "@/lib/reliquary";
import { sumRewards } from "@/lib/sumRewards";
import type { Picks } from "@/lib/types";

export interface ReliquaryTotals {
  lit: number;
  total: number;
  /** Weapon set passive points. */
  points: number;
  spirit: number;
  /** Flat maximum Life. A different stat from `lifePercent`: never add them together. */
  life: number;
  lifePercent: number;
  manaPercent: number;
  charmSlots: number;
  /** Per element: never one sum. */
  resistance: Record<Element, number>;
  /** Bonuses picked on lit cards, never added to the numbers. */
  picks: { id: string; name: string; text: string }[];
}

/** What the lit cards add up to. Ids that aren't cards (route and bench ticks) are ignored. */
export function reliquaryTotals(lit: ReadonlySet<string>, picks: Picks): ReliquaryTotals {
  const cards = RELIQUARY_CARDS.filter((c) => lit.has(c.id));
  const t = sumRewards(cards);
  return {
    lit: cards.length,
    total: RELIQUARY_CARDS.length,
    points: t.passivePoints,
    spirit: t.spirit,
    life: t.life,
    lifePercent: t.lifePercent,
    manaPercent: t.manaPercent,
    charmSlots: t.charmSlots,
    resistance: t.resistance,
    picks: cards.flatMap((c) => {
      const text = pickedOptions(c, picks[c.id]).join(", ");
      return text ? [{ id: c.id, name: c.name, text }] : [];
    }),
  };
}

const plus = (n: number, unit = "") => (n > 0 ? `+${n}${unit}` : "");

/** "+10% each" for all three, "Cold +10%" for one, "Cold, Fire +10%" for two that match. */
function resistanceText(r: ReliquaryTotals["resistance"]): string {
  const on = (["cold", "fire", "lightning"] as const).filter((e) => r[e] > 0);
  if (on.length === 0) return "0";
  if (on.some((e) => r[e] !== r[on[0]!])) return on.map((e) => `${ELEMENT_NAME[e]} +${r[e]}%`).join(", ");
  return on.length === 3 ? `+${r.cold}% each` : `${on.map((e) => ELEMENT_NAME[e]).join(", ")} +${r[on[0]!]}%`;
}

/** The four figures every view shows, in order. */
export function totalsRow(t: ReliquaryTotals): { key: "points" | "spirit" | "life" | "resistance"; label: string; value: string; icon: CardIcon }[] {
  return [
    { key: "points", label: "Points", value: plus(t.points) || "0", icon: "points" },
    { key: "spirit", label: "Spirit", value: plus(t.spirit) || "0", icon: "spirit" },
    { key: "life", label: "Life", value: [plus(t.life), plus(t.lifePercent, "%")].filter(Boolean).join(", ") || "0", icon: "life" },
    { key: "resistance", label: "Resistances", value: resistanceText(t.resistance), icon: "resistance" },
  ];
}
