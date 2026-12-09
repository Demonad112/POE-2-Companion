import type { SourceRef } from "@/lib/types";

/**
 * The ten classes on the Start page. Play styles are general archetypes from the early-access game, not 1.0
 * numbers; the two new 1.0 classes stay "unknown" until there is data.
 */
export interface StartClass {
  id: string;
  name: string;
  /** One line, no numbers. `undefined` for classes with no data yet. */
  playStyle?: string;
  newIn?: "1.0";
}

export const START_CLASSES_SOURCE: SourceRef = {
  sourceDoc: "site-status",
  asOfPatch: "0.5",
  verified: "unverified",
  note: "General archetypes from the early-access game; not checked against 1.0.",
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
  { id: "duelist", name: "Duelist", newIn: "1.0" },
  { id: "shadow", name: "Shadow", newIn: "1.0" },
];
