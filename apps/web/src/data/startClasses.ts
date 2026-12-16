import type { SourceRef } from "@/lib/types";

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
}

export const START_CLASSES_SOURCE: SourceRef = {
  sourceDoc: "site-status",
  asOfPatch: "0.5",
  verified: "unverified",
  note: "The eight early-access classes use general archetypes not checked against 1.0. Duelist and Shadow are from 1.0 class guides.",
};

export const START_CLASSES: StartClass[] = [
  { id: "warrior", name: "Warrior", playStyle: "Slow, heavy melee. Tough and forgiving." },
  { id: "mercenary", name: "Mercenary", playStyle: "Crossbow ranged fighter with gadgets." },
  { id: "ranger", name: "Ranger", playStyle: "Bows from a distance. Fast and mobile." },
  { id: "huntress", name: "Huntress", playStyle: "Spears and a companion. Mobile melee." },
  { id: "witch", name: "Witch", playStyle: "Spells and minions. Others do the fighting." },
  { id: "sorceress", name: "Sorceress", playStyle: "Elemental spells. Strong but fragile." },
  { id: "monk", name: "Monk", playStyle: "Quarterstaff strikes and spells up close." },
  { id: "druid", name: "Druid", playStyle: "Shapeshifting, totems and nature spells." },
  {
    id: "duelist",
    name: "Duelist",
    playStyle: "Swords and stances. Wait for an opening, then strike.",
    newIn: "1.0",
    ascendancies: ["Knight", "Master at Arms"],
  },
  {
    id: "shadow",
    name: "Shadow",
    playStyle: "Daggers, traps and stealth. Set up, then strike.",
    newIn: "1.0",
    ascendancies: ["Assassin", "Infiltrator"],
  },
];
