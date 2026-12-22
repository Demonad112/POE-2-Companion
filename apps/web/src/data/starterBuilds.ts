import type { DetailText } from "@/lib/detailMode";

export type BuildPlayStyle = "minions" | "totems" | "ranged" | "melee" | "caster" | "traps";
export type BuildDifficulty = "easy" | "medium" | "hard";
export type BuildBudget = "start" | "mid" | "high";

export const BUILD_STAGES = {
  starter: "Starter guides",
  leveling: "Leveling snapshots",
  endgame: "Endgame examples",
  bis: "Best in slot",
} as const;
export type BuildStage = keyof typeof BUILD_STAGES;

interface BuildSummary {
  id: string;
  name: string;
  className: string;
  ascendancy?: string;
  playStyle: BuildPlayStyle;
  difficulty?: BuildDifficulty;
  budget?: BuildBudget;
  patch: "1.0";
  href: string;
  notes: DetailText;
}

type GuideBuild = BuildSummary & {
  kind: "guide";
  stage: "starter" | "endgame" | "bis";
  creator: string;
  updatedOn: string;
  inProgress?: boolean;
};

/**
 * A PoB2 code the Companion ships and has checked. `verified` only when the decoded code's class, ascendancy, level and
 * main skill all match the card (apps/web/test/starterBuilds.test.ts decodes every one). Anything else stays link-only.
 */
export interface VerifiedPob {
  status: "verified";
  /** The shipped byte copy under `public/`, served at this path (prefix with BASE_PATH). */
  codePath: `/examples/${string}.code.txt`;
  /** Where the code was published for sharing. Equals the card's `href`. */
  sourceUrl: string;
  /** Who published or supplied it. */
  publishedBy: string;
  /** The day the decoded identity was checked against the card. */
  checkedOn: string;
  decodedLevel: number;
}

type SnapshotBuild = BuildSummary & {
  kind: "snapshot";
  stage: "leveling" | "endgame";
  level: number;
  pob?: VerifiedPob;
};

export type BuildRecord = GuideBuild | SnapshotBuild;

// Creator-authored pages reviewed December 19, 2026. The dates describe the guide updates.
// The guide action opens the source. Each bundled snapshot keeps its original saved build ID and, once its code is
// checked, ships that code so Builds can open it in the Character reference slot.
export const BUILDS: readonly BuildRecord[] = [
  {
    id: "fubgun-shadow-trapper",
    kind: "guide",
    stage: "starter",
    name: "Shadow Trapper",
    className: "Shadow",
    ascendancy: "Infiltrator",
    playStyle: "traps",
    difficulty: "medium",
    patch: "1.0",
    creator: "Fubgun",
    updatedOn: "2026-12-18",
    href: "https://mobalytics.gg/poe-2/builds/shadow-league-starter-leveling-guide",
    notes: {
      basic: "Start with Freezing Trap and follow the gear and skill setup for your level.",
      pro: "Fubgun starts with Freezing Trap and adds Concussive Trap during Act 1. The guide has five campaign variants and links a separate endgame setup after the campaign.",
    },
  },
  {
    id: "ronarray-duelist-cyclone",
    kind: "guide",
    stage: "starter",
    name: "Cyclone and Charged Slash",
    className: "Duelist",
    ascendancy: "Master at Arms",
    playStyle: "melee",
    patch: "1.0",
    creator: "Ronarray",
    updatedOn: "2026-12-18",
    inProgress: true,
    href: "https://mobalytics.gg/poe-2/builds/cyclone-duelist-build-leveling-starter",
    notes: {
      basic: "Follow the sword leveling setup first. Switch to the endgame setup when you reach maps.",
      pro: "Ronarray separates leveling progression from Cyclone and Charged Slash endgame setups. Match the guide's variant to your progress before copying its gems and gear.",
    },
  },
  {
    id: "scorpius-oracle-plants",
    kind: "guide",
    stage: "starter",
    name: "Plants Oracle",
    className: "Druid",
    ascendancy: "Oracle",
    playStyle: "caster",
    patch: "1.0",
    creator: "Scorpius",
    updatedOn: "2026-12-13",
    inProgress: true,
    href: "https://mobalytics.gg/poe-2/builds/plant-oracle-druid",
    notes: {
      basic: "Follow the leveling sections to build around plant spells as the skills unlock.",
      pro: "Scorpius’s 1.0 plants guide has campaign variants. Compare the gem and gear sections for your level before moving to the next variant.",
    },
  },
  {
    id: "deadrabb1t-infernalist-ed-contagion",
    kind: "guide",
    stage: "starter",
    name: "Essence Drain and Contagion",
    className: "Witch",
    ascendancy: "Infernalist",
    playStyle: "caster",
    patch: "1.0",
    creator: "DEADRABB1T",
    updatedOn: "2026-12-19",
    href: "https://mobalytics.gg/poe-2/builds/edc-blackflame-infernalist-league-starter-to-endgame",
    notes: {
      basic: "Follow the campaign setup first. Add the chaos skill setup as it opens up.",
      pro: "This Infernalist guide uses Demon Form and Blackflame Covenant, with Essence Drain and Contagion for clearing and a separate single-target plan. Check the campaign stages before copying the later setups.",
    },
  },
  {
    id: "scorpius-martial-artist-spin",
    kind: "guide",
    stage: "starter",
    name: "Spin to Win Martial Artist",
    className: "Monk",
    ascendancy: "Martial Artist",
    playStyle: "melee",
    patch: "1.0",
    creator: "Scorpius",
    updatedOn: "2026-12-16",
    inProgress: true,
    href: "https://mobalytics.gg/poe-2/builds/martial-artist-league-starter-scorpius",
    notes: {
      basic: "Pick the leveling setup first, then work toward Whirling Assault.",
      pro: "The guide uses Whirling Assault for combo generation and Falling Thunder to spend Power Charges. Use the revised 1.0 endgame variant when you get there.",
    },
  },
  {
    id: "shadow-fire-trap-22",
    kind: "snapshot",
    stage: "leveling",
    name: "Fire Trap",
    className: "Shadow",
    level: 22,
    playStyle: "traps",
    difficulty: "medium",
    patch: "1.0",
    href: "https://poe2db.tw/pob/QAHbeipJUr",
    pob: {
      status: "verified",
      codePath: "/examples/shadow-fire-trap-22.code.txt",
      sourceUrl: "https://poe2db.tw/pob/QAHbeipJUr",
      publishedBy: "poe2db.tw share, supplied by the repository owner 2026-12-17",
      checkedOn: "2026-12-20",
      decodedLevel: 22,
    },
    notes: {
      basic: "Compare your campaign gear and gems to this level-22 Shadow.",
      pro: "This PoB captures one point in the campaign before taking an ascendancy. Use the Shadow Trapper guide for a step-by-step route.",
    },
  },
  {
    id: "lich-essence-drain-96",
    kind: "snapshot",
    stage: "endgame",
    name: "Essence Drain",
    className: "Witch",
    ascendancy: "Lich",
    level: 96,
    playStyle: "caster",
    difficulty: "easy",
    budget: "high",
    patch: "1.0",
    href: "https://poe2db.tw/pob/eSxoQxveYs",
    pob: {
      status: "verified",
      codePath: "/examples/lich-essence-drain-96.code.txt",
      sourceUrl: "https://poe2db.tw/pob/eSxoQxveYs",
      publishedBy: "poe2db.tw share, supplied by the repository owner 2026-12-17",
      checkedOn: "2026-12-20",
      decodedLevel: 96,
    },
    notes: {
      basic: "Use this geared Lich to compare late-game gear and skill links.",
      pro: "This level-96 PoB wears several uniques. Compare it with other Lich setups once you have the gear. The Infernalist starter follows a different ascendancy.",
    },
  },
  {
    id: "lich-despair-96",
    kind: "snapshot",
    stage: "endgame",
    name: "Despair",
    className: "Witch",
    ascendancy: "Lich",
    level: 96,
    playStyle: "caster",
    difficulty: "medium",
    budget: "high",
    patch: "1.0",
    href: "https://poe2db.tw/pob/bQavefzEUo",
    pob: {
      status: "verified",
      codePath: "/examples/lich-despair-96.code.txt",
      sourceUrl: "https://poe2db.tw/pob/bQavefzEUo",
      publishedBy: "poe2db.tw share, supplied by the repository owner 2026-12-17",
      checkedOn: "2026-12-20",
      decodedLevel: 96,
    },
    notes: {
      basic: "Use this geared Lich to see one late-game curse setup.",
      pro: "The recorded main socket group contains Despair and curse supports. The active skill index does not resolve to a gem in the import, so check the selected skill in PoB before comparing damage.",
    },
  },
  {
    id: "oracle-detonate-dead-90",
    kind: "snapshot",
    stage: "endgame",
    name: "Detonate Dead",
    className: "Druid",
    ascendancy: "Oracle",
    level: 90,
    playStyle: "caster",
    difficulty: "medium",
    budget: "mid",
    patch: "1.0",
    href: "https://poe2db.tw/pob/ekmlh9E7K0",
    pob: {
      status: "verified",
      codePath: "/examples/oracle-detonate-dead-90.code.txt",
      sourceUrl: "https://poe2db.tw/pob/ekmlh9E7K0",
      publishedBy: "poe2db.tw share, supplied by the repository owner 2026-12-17",
      checkedOn: "2026-12-20",
      decodedLevel: 90,
    },
    notes: {
      basic: "Compare your late-game Oracle with this corpse-explosion setup.",
      pro: "Detonate Dead is the selected main skill in this PoB, alongside Entangle and Thrashing Vines. The Plants Oracle guide covers campaign progression separately.",
    },
  },
  {
    id: "smith-of-kitava-shield-wall-99",
    kind: "snapshot",
    stage: "endgame",
    name: "Shield Wall",
    className: "Warrior",
    ascendancy: "Smith of Kitava",
    level: 99,
    playStyle: "melee",
    difficulty: "medium",
    budget: "high",
    patch: "1.0",
    href: "https://poe2db.tw/pob/pFdvfbhsS5",
    pob: {
      status: "verified",
      codePath: "/examples/smith-of-kitava-shield-wall-99.code.txt",
      sourceUrl: "https://poe2db.tw/pob/pFdvfbhsS5",
      publishedBy: "poe2db.tw share, supplied by the repository owner 2026-12-17",
      checkedOn: "2026-12-20",
      decodedLevel: 99,
    },
    notes: {
      basic: "Treat this as a late upgrade reference. It uses Mageblood.",
      pro: "The supplied Shield Wall PoB is a level-99 Smith of Kitava with multiple uniques. Its item set is an example of a geared character.",
    },
  },
  {
    id: "captainlance9-chayula-chaos-dagger",
    kind: "guide",
    stage: "endgame",
    name: "Chayula Chaos Daggers",
    className: "Monk",
    ascendancy: "Acolyte of Chayula",
    playStyle: "melee",
    difficulty: "hard",
    patch: "1.0",
    creator: "CaptainLance9",
    updatedOn: "2026-12-18",
    href: "https://mobalytics.gg/poe-2/builds/chaos-dagger-chayula-shade-master",
    notes: {
      basic: "Use this as an advanced Monk reference. Its early setup borrows gear and a skill gem from a Shadow.",
      pro: "CaptainLance9’s early route starts a Shadow and transfers daggers and Viper Strike to the Monk. The endgame plan uses Chayula’s Breach bonuses and Archon of Chayula.",
    },
  },
];

/** True only for a snapshot whose shipped code passed the identity check for this exact card. Guides are link-only. */
export function canAnalyzeBuild(build: BuildRecord): build is SnapshotBuild & { pob: VerifiedPob } {
  if (build.kind !== "snapshot" || !build.pob) return false;
  const p = build.pob;
  return p.status === "verified" && p.decodedLevel === build.level && p.sourceUrl === build.href && p.codePath === `/examples/${build.id}.code.txt`;
}

export interface BuildFilters {
  stage: BuildStage | "";
  playStyle: BuildPlayStyle | "";
  difficulty: BuildDifficulty | "";
  budget: BuildBudget | "";
  className: string;
  leagueStart: boolean;
}

export const NO_FILTERS: BuildFilters = { stage: "", playStyle: "", difficulty: "", budget: "", className: "", leagueStart: false };

/** How many of the filter controls are set: the figure on the phone Filters button. */
export function activeFilterCount(filters: BuildFilters): number {
  return Object.values(filters).filter(Boolean).length;
}

export function filterBuilds(builds: readonly BuildRecord[], filters: BuildFilters): BuildRecord[] {
  return builds.filter((build) =>
    (!filters.stage || build.stage === filters.stage) &&
    (!filters.playStyle || build.playStyle === filters.playStyle) &&
    (!filters.difficulty || build.difficulty === filters.difficulty) &&
    (!filters.budget || build.budget === filters.budget) &&
    (!filters.className || build.className === filters.className) &&
    (!filters.leagueStart || (build.kind === "guide" && build.stage === "starter")),
  );
}

export function filtersFromQuery(search: string): BuildFilters {
  const query = new URLSearchParams(search);
  const pick = <T extends string>(key: string, values: readonly T[]): T | "" =>
    values.find((value) => value === query.get(key)) ?? "";

  return {
    stage: pick("stage", Object.keys(BUILD_STAGES) as BuildStage[]),
    playStyle: pick("style", ["minions", "totems", "ranged", "melee", "caster", "traps"]),
    difficulty: pick("difficulty", ["easy", "medium", "hard"]),
    budget: pick("budget", ["start", "mid", "high"]),
    className: query.get("class") ?? "",
    leagueStart: query.get("leaguestart") === "1",
  };
}
