/**
 * The Campaign Reliquary's 26 cards, one per permanent campaign reward, in play order.
 *
 * `@/data/campaign` is the source of every fact here. They are repeated so that Home can show cards without downloading
 * the whole guide text; `test/reliquary.test.ts` fails if a zone, reward or option stops matching the guide. Only the
 * card names are this file's own. How-to text is in `@/data/reliquaryDetails`.
 */
import type { Element, Reward } from "@/data/campaign";
import { BASE_PATH } from "@/lib/basePath";

export type CardIcon = "points" | "spirit" | "life" | "mana" | "charm" | Element | "choice" | "resistance";

interface CardFacts {
  /** The campaign step id. Lit = this id is in the saved `campaign.doneStepIds`. */
  id: string;
  act: 1 | 2 | 3 | 4 | 5 | 6;
  name: string;
  zone: string;
  rewards?: readonly Reward[];
  /** One entry per pick to make: 1 for most choice cards, 3 for Three Tattoos. Picks are saved by option index. */
  choices?: readonly { options: readonly string[] }[];
  /** The pick can't be changed later in the game. */
  permanentPick?: boolean;
}

export interface ReliquaryCardData extends CardFacts {
  /** 1 to 26. */
  no: number;
  /** "+10%", "+2", "Pick 1". `cardFace` gives the value once a bonus is picked. */
  stat: string;
  /** "+10% Cold Resistance", "+2 weapon set points". */
  reward: string;
  icon: CardIcon;
}

const FACTS: readonly CardFacts[] = [
  { id: "campaign-a1-beira", act: 1, name: "Beira", zone: "Clearfell", rewards: [{ kind: "resistance", element: "cold", amount: 10 }] },
  { id: "campaign-a1-crowbell", act: 1, name: "The Crowbell", zone: "The Hunting Grounds", rewards: [{ kind: "passive-points", amount: 2 }] },
  { id: "campaign-a1-king-in-the-mists", act: 1, name: "King in the Mists", zone: "Freythorn", rewards: [{ kind: "spirit", amount: 30 }] },
  { id: "campaign-a1-una-lute", act: 1, name: "Una's Lute", zone: "Ogham Farmlands", rewards: [{ kind: "passive-points", amount: 2 }] },
  { id: "campaign-a1-candlemass", act: 1, name: "Candlemass", zone: "Ogham Manor", rewards: [{ kind: "life", amount: 20 }] },
  { id: "campaign-a2-kabala", act: 2, name: "Kabala", zone: "Keth", rewards: [{ kind: "passive-points", amount: 2 }] },
  { id: "campaign-a2-charm-altar", act: 2, name: "Relic Altar", zone: "The Valley of the Titans", rewards: [{ kind: "charm-slot", amount: 1 }], choices: [{ options: ["30% increased Charm Charges gained", "30% increased Charm Effect Duration"] }] },
  { id: "campaign-a2-final-letter", act: 2, name: "Final Letter", zone: "Deshar", rewards: [{ kind: "passive-points", amount: 2 }] },
  { id: "campaign-a2-garukhan-shrine", act: 2, name: "Garukhan Shrine", zone: "The Spires of Deshar", rewards: [{ kind: "resistance", element: "lightning", amount: 10 }] },
  { id: "campaign-a3-silverfist", act: 3, name: "Mighty Silverfist", zone: "Jungle Ruins", rewards: [{ kind: "passive-points", amount: 2 }] },
  { id: "campaign-a3-venom-crypts", act: 3, name: "Servi's Venom", zone: "The Venom Crypts", choices: [{ options: ["25% increased Stun Threshold", "30% increased Elemental Ailment Threshold", "25% increased Mana Regeneration Rate"] }] },
  { id: "campaign-a3-ignagduk", act: 3, name: "Ignagduk", zone: "The Azak Bog", rewards: [{ kind: "spirit", amount: 30 }] },
  { id: "campaign-a3-blackjaw", act: 3, name: "Blackjaw", zone: "Jiquani's Machinarium", rewards: [{ kind: "resistance", element: "fire", amount: 10 }] },
  { id: "campaign-a3-sacrificial-heart", act: 3, name: "Sacrificial Heart", zone: "Aggorat", rewards: [{ kind: "passive-points", amount: 2 }] },
  { id: "campaign-a4-omniphobia", act: 4, name: "Omniphobia", zone: "Journey's End", rewards: [{ kind: "passive-points", amount: 2 }] },
  { id: "campaign-a4-navali-gift", act: 4, name: "Navali's Gift", zone: "Eye of Hinekora", rewards: [{ kind: "mana-percent", amount: 5 }] },
  { id: "campaign-a4-tattoos", act: 4, name: "Three Tattoos", zone: "Halls of the Dead", choices: [{ options: ["+5 Dexterity", "+5% Lightning Resistance"] }, { options: ["+5 Intelligence", "+5% Cold Resistance"] }, { options: ["+5 Strength", "+5% Fire Resistance"] }], permanentPick: true },
  { id: "campaign-a4-yama", act: 4, name: "Yama the White", zone: "Halls of the Dead", rewards: [{ kind: "passive-points", amount: 2 }] },
  { id: "campaign-a4-kaimana", act: 4, name: "Shark Fin", zone: "Whakapanu Island", choices: [{ options: ["Kaom's Lesson", "Rakiata's Lesson"] }] },
  { id: "campaign-a4-goddess-of-justice", act: 4, name: "Goddess of Justice", zone: "Abandoned Prison", choices: [{ options: ["30% increased Life Recovery from Flasks", "30% increased Mana Recovery from Flasks"] }] },
  { id: "campaign-a5-cisterns", act: 5, name: "Vermin Lord", zone: "The Cisterns", rewards: [{ kind: "life-percent", amount: 5 }] },
  { id: "campaign-a5-grand-arena", act: 5, name: "Thrax", zone: "The Grand Arena", rewards: [{ kind: "passive-points", amount: 2 }] },
  { id: "campaign-a5-blighted-crypt", act: 5, name: "Heart of the Blight", zone: "Blighted Crypt", rewards: [{ kind: "spirit", amount: 40 }] },
  { id: "campaign-a5-den-of-pleasure", act: 5, name: "Armando", zone: "Den of Pleasure", rewards: [{ kind: "passive-points", amount: 2 }] },
  { id: "campaign-a6-oriana", act: 6, name: "Oriana", zone: "Oriana's Dream", rewards: [{ kind: "passive-points", amount: 2 }] },
  { id: "campaign-a6-doryani", act: 6, name: "Doryani", zone: "The Ziggurat Refuge", rewards: [{ kind: "passive-points", amount: 2 }] },
];

export const ELEMENT_NAME: Record<Element, string> = { cold: "Cold", lightning: "Lightning", fire: "Fire" };

const amount = (r: Reward): string => {
  if (r.kind === "bench") return "";
  const percent = r.kind === "resistance" || r.kind === "life-percent" || r.kind === "mana-percent";
  return `+${r.amount}${percent ? "%" : ""}`;
};

/** A reward in full words: "+2 weapon set points", "+10% Cold Resistance". */
function rewardText(r: Reward): string {
  switch (r.kind) {
    case "passive-points":
      return `${amount(r)} weapon set ${r.amount === 1 ? "point" : "points"}`;
    case "spirit":
      return `${amount(r)} Spirit`;
    case "resistance":
      return `${amount(r)} ${ELEMENT_NAME[r.element]} Resistance`;
    case "life":
    case "life-percent":
      return `${amount(r)} maximum Life`;
    case "mana-percent":
      return `${amount(r)} maximum Mana`;
    case "charm-slot":
      return `${amount(r)} Charm ${r.amount === 1 ? "Slot" : "Slots"}`;
    case "bench":
      return "";
  }
}

const ICONS: Record<Exclude<Reward["kind"], "resistance" | "bench">, CardIcon> = {
  "passive-points": "points",
  spirit: "spirit",
  life: "life",
  "life-percent": "life",
  "mana-percent": "mana",
  "charm-slot": "charm",
};

function toCard(f: CardFacts, i: number): ReliquaryCardData {
  const [r] = f.rewards ?? [];
  const n = f.choices?.length ?? 0;
  return {
    ...f,
    no: i + 1,
    stat: r ? amount(r) : `Pick ${n}`,
    reward: r ? rewardText(r) : n > 1 ? `Choose ${n} bonuses` : "Choose a bonus",
    icon: !r || r.kind === "bench" ? "choice" : r.kind === "resistance" ? r.element : ICONS[r.kind],
  };
}

export const RELIQUARY_CARDS: readonly ReliquaryCardData[] = FACTS.map(toCard);
export const RELIQUARY_CARD_IDS: readonly string[] = FACTS.map((f) => f.id);

/** Beira and Oriana exist only at 450 px wide; their large file is that size, not upscaled. */
export const largeArtWidth = (id: string): number => (id === "campaign-a1-beira" || id === "campaign-a6-oriana" ? 450 : 640);

/** One lit picture per card, 240 px (`sm`) or 640 px (`lg`) wide. Missing cards are the same file dimmed in CSS. */
export const cardArt = (id: string, size: "sm" | "lg"): string => `${BASE_PATH}/images/reliquary/${id}-${size === "sm" ? 240 : 640}.webp`;
