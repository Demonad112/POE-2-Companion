import type { SourceRef } from "@/lib/types";
import { guides10Source } from "./sourceMeta";

export type BuildPlayStyle = "minions" | "totems" | "ranged" | "melee" | "caster" | "traps";
export type BuildDifficulty = "easy" | "medium" | "hard";
export type BuildBudget = "start" | "mid" | "high";
export type BuildTier = "S" | "A" | "B" | "C";

/**
 * One build on /builds (F13). The list is the five 1.0 builds the owner supplied (PoB2 codes in
 * `packages/core/test/pob2/poe2db-1-0/`, one file per `id`), in rank order. Class, ascendancy, level and main skill are
 * read from each code. `tier` is the ascendancy's league-start tier on the ConquestCapped 1.0 list; the rank weighs that
 * with poe.ninja usage and the other `RANK_SOURCES`. Difficulty and budget are this site's judgement (budget from the
 * uniques the code wears), not game data.
 */
export interface StarterBuild {
  id: string;
  /** 1 = the top pick. */
  rank: number;
  name: string;
  className: string;
  ascendancy?: string;
  /** Character level in the supplied code. */
  level: number;
  /** League-start tier of the ascendancy (or, for a code with none yet, the one the sources point it at). */
  tier: BuildTier;
  playStyle: BuildPlayStyle;
  difficulty: BuildDifficulty;
  budget: BuildBudget;
  /** The sources call this archetype a good fresh-league start. */
  leagueStart: boolean;
  /** Why it sits at this rank, citing the sources. */
  whyRank: string;
  whyEasy: string;
  watchOut: string;
  /** The build's PoB page on poe2db (the link the owner supplied). */
  pobUrl: string;
  source: SourceRef;
}

/** Date the ranking was made, and the sources it rests on (each with the date it was published or captured). */
export const RANKED_ON = "2026-12-18";
export const RANK_SOURCES: { name: string; date: string; url: string }[] = [
  {
    name: "poe.ninja usage (Conquerors of Wraeclast SC, via Ninth Sky Games)",
    date: "2026-12-12",
    url: "https://ninthskygames.com/en/poe2/guides/poe2-1-0-most-played-builds",
  },
  { name: "ConquestCapped 1.0 starter tier list", date: "2026-12-11", url: "https://conquestcapped.com/guides/path-of-exile-2/starter-tier-list/" },
  { name: "KeenGamer 1.0 class tier list", date: "2026-12-14", url: "https://www.keengamer.com/articles/guides/path-of-exile-2-poe-2-1-0-best-class-tier-list/" },
  { name: "ARPG Meta launch-week ladder tier list", date: "2026-12-17", url: "https://arpgmeta.com/poe-2-builds-tier-list/" },
];

const ranked = (note: string): SourceRef =>
  guides10Source(`Owner-supplied 1.0 PoB code, ranked ${RANKED_ON}. ${note}`);

export const STARTER_BUILDS: StarterBuild[] = [
  {
    id: "shadow-fire-trap-22",
    rank: 1,
    name: "Fire Trap",
    className: "Shadow",
    level: 22,
    tier: "S",
    playStyle: "traps",
    difficulty: "medium",
    budget: "start",
    leagueStart: true,
    whyRank: "Shadow traps lead 1.0: Infiltrator is S tier on ConquestCapped and ARPG Meta, and the second most played ascendancy on poe.ninja.",
    whyEasy: "Traps do the damage, so you set them and step back. It is a campaign build, so it needs no currency.",
    watchOut: "Placing traps takes practice, and ARPG Meta says pure cooldown trap setups feel slow early.",
    pobUrl: "https://poe2db.tw/pob/QAHbeipJUr",
    source: ranked("Level 22 campaign code with no ascendancy yet; Infiltrator is where the sources point trap Shadows."),
  },
  {
    id: "lich-essence-drain-96",
    rank: 2,
    name: "Essence Drain",
    className: "Witch",
    ascendancy: "Lich",
    level: 96,
    tier: "A",
    playStyle: "caster",
    difficulty: "easy",
    budget: "high",
    leagueStart: true,
    whyRank: "Essence Drain and Contagion Lich is named by ConquestCapped, KeenGamer and ARPG Meta; ARPG Meta calls it the safest first character.",
    whyEasy: "Damage over time from range: cast, move on, and let it tick.",
    watchOut: "This code is a geared level 96 with several uniques. The archetype starts on cheap gear, but steady rather than fast in maps.",
    pobUrl: "https://poe2db.tw/pob/eSxoQxveYs",
    source: ranked("Lich is A tier on ConquestCapped; Witch is A tier on KeenGamer."),
  },
  {
    id: "lich-despair-96",
    rank: 3,
    name: "Despair",
    className: "Witch",
    ascendancy: "Lich",
    level: 96,
    tier: "A",
    playStyle: "caster",
    difficulty: "medium",
    budget: "high",
    leagueStart: false,
    whyRank: "Lich is A tier on ConquestCapped and KeenGamer, but none of the sources names a Despair build, so it sits below Essence Drain.",
    whyEasy: "A chaos curse build that stays at range and leans on Lich's defences.",
    watchOut: "An endgame code with several uniques; not a league-start pick.",
    pobUrl: "https://poe2db.tw/pob/bQavefzEUo",
    source: ranked("No source rates Despair as a main skill; the rank rests on the Lich tier."),
  },
  {
    id: "oracle-detonate-dead-90",
    rank: 4,
    name: "Detonate Dead",
    className: "Druid",
    ascendancy: "Oracle",
    level: 90,
    tier: "A",
    playStyle: "caster",
    difficulty: "medium",
    budget: "mid",
    leagueStart: false,
    whyRank: "Oracle is A tier on ConquestCapped and Druid is A tier on KeenGamer, but ConquestCapped calls Oracle weaker in the late game.",
    whyEasy: "Plants (Entangle, Thrashing Vines) hold packs while corpses explode.",
    watchOut: "Needs corpses to fire. The sources rate Oracle's plant setup for league start, not Detonate Dead itself.",
    pobUrl: "https://poe2db.tw/pob/ekmlh9E7K0",
    source: ranked("Not in poe.ninja's top ten ascendancies on Dec 12."),
  },
  {
    id: "smith-of-kitava-shield-wall-99",
    rank: 5,
    name: "Shield Wall",
    className: "Warrior",
    ascendancy: "Smith of Kitava",
    level: 99,
    tier: "C",
    playStyle: "melee",
    difficulty: "medium",
    budget: "high",
    leagueStart: false,
    whyRank: "Shield Wall is a top skill (S tier on Warbringer for ARPG Meta and KeenGamer), but ConquestCapped puts Smith of Kitava at C and says Warbringer is better early.",
    whyEasy: "Tanky shield melee that blocks a lot of what hits it.",
    watchOut: "This code wears Mageblood and other chase uniques. To start a league with Shield Wall, the sources pick Warbringer.",
    pobUrl: "https://poe2db.tw/pob/pFdvfbhsS5",
    source: ranked("Same code as the Try an example character button on /character."),
  },
];

export interface BuildFilters {
  playStyle: BuildPlayStyle | "";
  difficulty: BuildDifficulty | "";
  budget: BuildBudget | "";
  className: string;
  leagueStart: boolean;
}

export const NO_FILTERS: BuildFilters = { playStyle: "", difficulty: "", budget: "", className: "", leagueStart: false };

/** Filters combine with AND. Empty fields do not filter. */
export function filterBuilds(builds: readonly StarterBuild[], f: BuildFilters): StarterBuild[] {
  return builds.filter(
    (b) =>
      (!f.playStyle || b.playStyle === f.playStyle) &&
      (!f.difficulty || b.difficulty === f.difficulty) &&
      (!f.budget || b.budget === f.budget) &&
      (!f.className || b.className.split(" / ").includes(f.className)) &&
      (!f.leagueStart || b.leagueStart),
  );
}

/** Read `?difficulty=easy&leaguestart=1`-style links (from /start) into filters; unknown values are ignored. */
export function filtersFromQuery(search: string): BuildFilters {
  const q = new URLSearchParams(search);
  const pick = <T extends string>(key: string, ok: readonly T[]): T | "" => {
    const v = q.get(key);
    return v && (ok as readonly string[]).includes(v) ? (v as T) : "";
  };
  return {
    playStyle: pick("style", ["minions", "totems", "ranged", "melee", "caster", "traps"]),
    difficulty: pick("difficulty", ["easy", "medium", "hard"]),
    budget: pick("budget", ["start", "mid", "high"]),
    className: q.get("class") ?? "",
    leagueStart: q.get("leaguestart") === "1",
  };
}
