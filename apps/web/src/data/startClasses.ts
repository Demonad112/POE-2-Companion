import type { SourceRef } from "@/lib/types";
import { guides10Source } from "./sourceMeta";

/**
 * The ten classes on the Start page. Play styles are one plain line, no numbers. The eight early-access classes
 * carry general archetypes not re-checked for 1.0; Duelist and Shadow come from 1.0 class pages (ConquestCapped
 * Dec 11 and Pixel Twelve Dec 5 for play style; ConquestCapped, KeenGamer and poe-vault 1.0 patch notes for the
 * ascendancy names).
 */
export interface StartClass {
  id: string;
  name: string;
  /** One line, no numbers. `undefined` for classes with no data yet. */
  playStyle?: string;
  newIn?: "1.0";
  /** Ascendancy names, listed for the classes new in 1.0. */
  ascendancies?: string[];
  /** Where the row comes from, per class (B2): a 0.5 archetype is flagged "Written for 0.5" on 1.0; a 1.0 row isn't. */
  source: SourceRef;
}

/** The eight early-access classes: general archetypes written for 0.5 and not re-checked against 1.0. */
const EA: SourceRef = {
  sourceDoc: "site-status",
  asOfPatch: "0.5",
  verified: "confirmed",
  note: "A general 0.5 archetype, not checked against 1.0.",
};

const CLASS_GUIDES_10 = guides10Source(
  "Play style from ConquestCapped (Dec 11) and Pixel Twelve (Dec 5) 1.0 class pages; ascendancy names from ConquestCapped, KeenGamer and poe-vault 1.0 patch notes.",
);

export const START_CLASSES: StartClass[] = [
  { id: "warrior", name: "Warrior", playStyle: "Slow, heavy melee. Tough and forgiving.", source: EA },
  { id: "mercenary", name: "Mercenary", playStyle: "Crossbow ranged fighter with gadgets.", source: EA },
  { id: "ranger", name: "Ranger", playStyle: "Bows from a distance. Fast and mobile.", source: EA },
  { id: "huntress", name: "Huntress", playStyle: "Spears and a companion. Mobile melee.", source: EA },
  { id: "witch", name: "Witch", playStyle: "Spells and minions. Others do the fighting.", source: EA },
  { id: "sorceress", name: "Sorceress", playStyle: "Elemental spells. Strong but fragile.", source: EA },
  { id: "monk", name: "Monk", playStyle: "Quarterstaff strikes and spells up close.", source: EA },
  { id: "druid", name: "Druid", playStyle: "Shapeshifting, totems and nature spells.", source: EA },
  {
    id: "duelist",
    name: "Duelist",
    playStyle: "Swords and stances. Wait for an opening, then strike.",
    newIn: "1.0",
    ascendancies: ["Knight", "Master at Arms"],
    source: CLASS_GUIDES_10,
  },
  {
    id: "shadow",
    name: "Shadow",
    playStyle: "Daggers, traps and stealth. Set up, then strike.",
    newIn: "1.0",
    ascendancies: ["Assassin", "Infiltrator"],
    source: CLASS_GUIDES_10,
  },
];
