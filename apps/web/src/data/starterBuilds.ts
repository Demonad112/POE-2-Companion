import type { SourceRef } from "@/lib/types";

export type BuildPlayStyle = "minions" | "totems" | "ranged" | "melee" | "caster";
export type BuildDifficulty = "easy" | "medium" | "hard";
export type BuildBudget = "start" | "mid" | "high";
export type BuildRisk = "low" | "medium" | "high" | "unknown";

/**
 * One starter build. Difficulty, budget and play style are this site's own judgement, not game data. `risk10` is how
 * likely the build is to be hurt by 1.0 changes: "unknown" unless a 1.0 patch-note change touches its main skill or
 * ascendancy. No 1.0 numbers are stored here.
 */
export interface StarterBuild {
  id: string;
  name: string;
  className: string;
  ascendancy?: string;
  playStyle: BuildPlayStyle;
  difficulty: BuildDifficulty;
  budget: BuildBudget;
  /** Suited to a fresh league start with no currency. */
  leagueStart: boolean;
  risk10: BuildRisk;
  whyEasy: string;
  watchOut: string;
  guideUrl?: string;
  /** "pending" = prelaunch pick, shown under the Pending banner until a re-rank on live 1.0. */
  status: "pending" | "ranked";
  /** A slot with no real build behind it yet (the new 1.0 classes). It can't be chosen until it is rated. */
  placeholder?: boolean;
  source: SourceRef;
}

const prelaunch = (note: string): SourceRef => ({
  sourceDoc: "site-status",
  asOfPatch: "0.5",
  verified: "unverified",
  note: `Prelaunch pick from early-access play; difficulty and budget are our judgement. ${note}`,
});

export const STARTER_BUILDS: StarterBuild[] = [
  {
    id: "sorceress-disciple-djinn",
    name: "Djinn minions",
    className: "Sorceress",
    ascendancy: "Disciple of Varashta",
    playStyle: "minions",
    difficulty: "easy",
    budget: "start",
    leagueStart: true,
    risk10: "unknown",
    whyEasy: "Your minions fight and soak hits while you stay back and cast.",
    watchOut: "Minions need re-summoning after they die; keep an eye on them in big fights.",
    status: "pending",
    source: prelaunch("1.0 changes to this build are not checked."),
  },
  {
    id: "druid-oracle-grim-pillars",
    name: "Grim Pillars",
    className: "Druid",
    ascendancy: "Oracle",
    playStyle: "totems",
    difficulty: "easy",
    budget: "start",
    leagueStart: true,
    risk10: "unknown",
    whyEasy: "Totems do the damage while you move, so there is little to aim.",
    watchOut: "Totems are placed, not carried: you re-place them as you move through a map.",
    status: "pending",
    source: prelaunch("1.0 changes to this build are not checked."),
  },
  {
    id: "ranger-deadeye-ice-shot",
    name: "Ice Shot",
    className: "Ranger",
    ascendancy: "Deadeye",
    playStyle: "ranged",
    difficulty: "medium",
    budget: "start",
    leagueStart: true,
    risk10: "unknown",
    whyEasy: "Fast, mobile and ranged: you rarely get hit when you keep your distance.",
    watchOut: "Low life pool. A few mistakes in a row can be fatal, so watch your resistances.",
    status: "pending",
    source: prelaunch("1.0 changes to this build are not checked."),
  },
  {
    id: "monk-martial-artist-whirling-assault",
    name: "Whirling Assault",
    className: "Monk",
    ascendancy: "Martial Artist",
    playStyle: "melee",
    difficulty: "medium",
    budget: "mid",
    leagueStart: false,
    risk10: "medium",
    whyEasy: "Strong close-range damage with good mobility between packs.",
    watchOut: "The 1.0 notes change the Martial Artist's Hollow Form, so expect a different feel to its power charges.",
    status: "pending",
    source: prelaunch("Risk reflects the announced Martial Artist Hollow Form change in the 1.0 patch notes."),
  },
  {
    id: "huntress-spirit-walker-twister",
    name: "Twister",
    className: "Huntress",
    ascendancy: "Spirit Walker",
    playStyle: "melee",
    difficulty: "medium",
    budget: "start",
    leagueStart: true,
    risk10: "medium",
    whyEasy: "Spear volleys clear packs quickly while you keep moving.",
    watchOut: "The 1.0 notes change Twister's timing, so how it clears may feel different at launch.",
    status: "pending",
    source: prelaunch("Risk reflects the announced Twister repeat-interval change in the 1.0 patch notes."),
  },
  {
    id: "duelist-shadow-unknown",
    name: "Duelist and Shadow",
    className: "Duelist / Shadow",
    playStyle: "melee",
    difficulty: "medium",
    budget: "start",
    leagueStart: true,
    risk10: "unknown",
    whyEasy: "Unknown until launch: the two new 1.0 classes have no data to rank yet.",
    watchOut: "Not rated. Check back after the re-rank.",
    status: "pending",
    placeholder: true,
    source: prelaunch("Both are new in 1.0; difficulty and budget here are placeholders, not a rating."),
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
    playStyle: pick("style", ["minions", "totems", "ranged", "melee", "caster"]),
    difficulty: pick("difficulty", ["easy", "medium", "hard"]),
    budget: pick("budget", ["start", "mid", "high"]),
    className: q.get("class") ?? "",
    leagueStart: q.get("leaguestart") === "1",
  };
}
