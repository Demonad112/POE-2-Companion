import type { SourceRef } from "@/lib/types";
import { tierList10Source } from "./sourceMeta";

/**
 * The ten classes on the Start page. Play styles are one plain line, no numbers. Every class carries a rough 1.0
 * starter rank from dated 1.0 tier lists (F13). The eight early-access classes keep general play-style archetypes; Duelist and Shadow come from 1.0 class pages (ConquestCapped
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
  /** Rough 1.0 league-starter rank (F13), from the tier lists in `TIER_LISTS_10` (sourceMeta.ts). */
  starterRank?: "S" | "A" | "B" | "C";
  /** One line on how the ascendancies rank as starters, e.g. "Infiltrator S, Assassin B". */
  ascendancyRanks?: string;
  /** Where the row comes from, per class (B2): a 0.5 archetype is flagged "Written for 0.5" on 1.0; a 1.0 row isn't. */
  source: SourceRef;
}

const CLASS_GUIDES_10 =
  "Play style from ConquestCapped (Dec 11) and Pixel Twelve (Dec 5) 1.0 class pages; ascendancy names from ConquestCapped, KeenGamer and poe-vault 1.0 patch notes.";

/** Starter rank sources for the eight early-access classes; the play-style line is the unchanged general archetype. */
const rank10 = (reason: string, ids: Parameters<typeof tierList10Source>[0] = ["S1", "S2", "S3"]) =>
  tierList10Source(ids, `${reason} The play-style line is a general archetype.`);

export const START_CLASSES: StartClass[] = [
  {
    id: "warrior",
    name: "Warrior",
    playStyle: "Slow, heavy melee. Tough and forgiving.",
    starterRank: "A",
    ascendancyRanks: "Titan A/S, Warbringer A, Smith of Kitava C",
    source: rank10("Mace buffs lift Titan and Warbringer to strong starters."),
  },
  {
    id: "mercenary",
    name: "Mercenary",
    playStyle: "Crossbow ranged fighter with gadgets.",
    starterRank: "S",
    ascendancyRanks: "Tactician S, Gemling Legionnaire S/A, Witchhunter C",
    source: rank10("Crossbows lead 1.0; Tactician tops the starter lists."),
  },
  {
    id: "ranger",
    name: "Ranger",
    playStyle: "Bows from a distance. Fast and mobile.",
    starterRank: "A",
    ascendancyRanks: "Pathfinder S/A, Deadeye A",
    source: rank10("Pathfinder and Deadeye are fast, reliable starters."),
  },
  {
    id: "huntress",
    name: "Huntress",
    playStyle: "Spears and a companion. Mobile melee.",
    starterRank: "A",
    ascendancyRanks: "Amazon A, Spirit Walker A/S, Ritualist C as a starter (S on the ladder)",
    source: rank10("Amazon and Spirit Walker are strong starters; Ritualist leads the ladder but scales late."),
  },
  {
    id: "witch",
    name: "Witch",
    playStyle: "Spells and minions. Others do the fighting.",
    starterRank: "A",
    ascendancyRanks: "Lich A, Infernalist A/B, Blood Mage D/C as a starter (B on the ladder), Abyssal Lich not ranked",
    source: rank10("Lich is a common ladder pick; Infernalist needs more setup; Blood Mage is a weak starter. The lists don't rank Abyssal Lich."),
  },
  {
    id: "sorceress",
    name: "Sorceress",
    playStyle: "Elemental spells. Strong but fragile.",
    starterRank: "B",
    ascendancyRanks: "Stormweaver B, Disciple of Varashta B, Chronomancer C",
    source: rank10("Rated B overall with a small ladder share.", ["S1", "S2"]),
  },
  {
    id: "monk",
    name: "Monk",
    playStyle: "Quarterstaff strikes and spells up close.",
    starterRank: "S",
    ascendancyRanks: "Acolyte of Chayula S, Martial Artist S/B, Invoker C",
    source: rank10("Acolyte of Chayula is a top starter; Invoker lags in the campaign."),
  },
  {
    id: "druid",
    name: "Druid",
    playStyle: "Shapeshifting, totems and nature spells.",
    starterRank: "B",
    ascendancyRanks: "Shaman and Oracle: 0.6% of the ladder together, not ranked separately",
    source: rank10("Shaman and Oracle together hold 0.6% of the ladder."),
  },
  {
    id: "duelist",
    name: "Duelist",
    playStyle: "Swords and stances. Wait for an opening, then strike.",
    newIn: "1.0",
    ascendancies: ["Knight", "Master at Arms"],
    starterRank: "A",
    ascendancyRanks: "Master at Arms S/B, Knight C/B",
    source: tierList10Source(["S1", "S2", "S3"], `${CLASS_GUIDES_10} Master at Arms is a top starter; Knight is harder for new players.`),
  },
  {
    id: "shadow",
    name: "Shadow",
    playStyle: "Daggers, traps and stealth. Set up, then strike.",
    newIn: "1.0",
    ascendancies: ["Assassin", "Infiltrator"],
    starterRank: "A",
    ascendancyRanks: "Infiltrator S, Assassin B",
    source: tierList10Source(["S1", "S2", "S5"], `${CLASS_GUIDES_10} Infiltrator is a top starter; Assassin is still settling.`),
  },
];

