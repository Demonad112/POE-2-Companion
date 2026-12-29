import { roadmapSteps } from "@/data/roadmap";
import { isShown } from "@/lib/visibleRows";
import { atlasClusters, memoryForks } from "@/data/atlasTree";
import { farmingStrategies, rankedStrategies } from "@/data/strategies";
import { pinnacleBosses } from "@/data/bosses";
import { META_BUILDS } from "@/lib/metaBuildsLive";
import { commonMistakes } from "@/data/commonMistakes";
import { atlasTrapNodes } from "@/data/trapNodes";
import { biomes } from "@/data/biomes";
import { atlasMechanicHref } from "@/lib/atlasMechanic";
import { oneZeroChanges, primerFacts } from "@/data/mechanicsPrimer";
import { FORGEMARK_GUIDE_ID, leagueQuestsActive, UPGRADING_FORGEMARKS } from "@/data/leagueQuests";
import { glossary } from "@/data/glossary";
import { METHODOLOGY_SECTIONS } from "@/data/methodology";
import type { Stage } from "@/lib/types";
import { FARM_PUBLIC } from "@/lib/farmAvailability";
import { withoutHidden } from "@/lib/pageAvailability";

export type SearchCategory =
  | "Checklist"
  | "Atlas"
  | "Strategy"
  | "Boss"
  | "Build"
  | "Mistake"
  | "Glossary"
  | "Character"
  | "Page";

export interface SearchEntry {
  id: string;
  title: string;
  subtitle: string;
  category: SearchCategory;
  href: string;
  aliases?: readonly string[];
}

// WarningPanel only renders a mistake on pages matching its appliesToStage,
// so the search result has to link to a page where the mistake's `id` will
// actually be present in the DOM — not every mistake applies to "roadmap".
const STAGE_HREF: Record<Stage, string> = {
  roadmap: "/checklist",
  atlas: "/atlas",
  dashboard: "/dashboard",
};
function hrefForMistake(stages: Stage[]): string {
  // While the planner is on hold, a mistake shown on another page links there; a Farm-only one drops out below.
  const visible = FARM_PUBLIC ? stages : stages.filter((s) => s !== "dashboard");
  return STAGE_HREF[(visible[0] ?? stages[0])] ?? "/checklist";
}

// The ranked list shows ten strategies; the other Farm entries (bosses, meta builds, Farm-only mistakes) need the planner.
export const searchIndex: SearchEntry[] = withoutHidden([
  {
    id: "character-import",
    title: "Character Import & Analysis",
    subtitle:
      "Paste a Path of Building code to see defenses, skills, and gear",
    category: "Character",
    href: "/character",
  },
  {
    id: "methodology",
    title: "About the data",
    subtitle:
      "What data the site runs on, how a Path of Building code is read and graded, how guide facts are sourced, and what is never guessed",
    category: "Page",
    href: "/methodology",
  },
  ...METHODOLOGY_SECTIONS.map((s): SearchEntry => ({
    id: s.id,
    title: `About the data: ${s.title}`,
    subtitle: s.summary,
    category: "Page",
    href: "/methodology",
  })),
  {
    id: "latest-changes",
    title: "About the data: Latest changes",
    subtitle: "Every app change and data regeneration, newest first",
    aliases: ["What's new", "Changelog"],
    category: "Page",
    href: "/methodology",
  },
  {
    id: "trade",
    title: "Trade search",
    subtitle: "Build a trade-site search from a base and mods",
    category: "Page",
    href: "/trade",
  },
  {
    id: "reliquary",
    title: "Campaign Reliquary",
    subtitle: "All 26 permanent campaign rewards as cards: claim them, pick bonuses, see your totals",
    category: "Page",
    href: "/reliquary",
  },
  ...(leagueQuestsActive() ? [{
    id: FORGEMARK_GUIDE_ID,
    title: "Upgrading Forgemarks",
    subtitle: UPGRADING_FORGEMARKS.map(({ name }) => name).join(" · "),
    aliases: UPGRADING_FORGEMARKS.map(({ formerName }) => formerName),
    category: "Glossary" as const,
    href: "/campaign",
  }] : []),
  ...roadmapSteps.filter(isShown).map((s): SearchEntry => ({
    id: s.id,
    title: s.title,
    subtitle: s.description,
    category: "Checklist",
    href: "/checklist",
  })),
  ...atlasClusters.filter(isShown).map((c): SearchEntry => ({
    id: c.id,
    title: c.name,
    subtitle: c.description,
    category: "Atlas",
    // Mechanic sub-tree clusters only exist in the DOM for the currently
    // active tab in MechanicSubTreeList, so carry the target mechanic
    // through as a query param the tab picker reads on mount.
    href: c.group === "mechanic-subtree" && c.mechanic
      ? atlasMechanicHref(c.mechanic)
      : "/atlas",
  })),
  ...memoryForks.filter(isShown).map((f): SearchEntry => ({
    id: f.id,
    title: f.title,
    subtitle: f.description,
    category: "Atlas",
    href: "/atlas",
  })),
  {
    id: "farm",
    title: "Farming strategies",
    subtitle: "Ten ways to farm the endgame, ranked from the 1.0 tier lists",
    aliases: ["Farm", "Currency"],
    category: "Page",
    href: "/dashboard",
  },
  ...(FARM_PUBLIC ? farmingStrategies : rankedStrategies).map((s): SearchEntry => ({
    id: s.id,
    title: s.name,
    subtitle: FARM_PUBLIC ? s.expectedReturn : (s.summary ?? s.name),
    category: "Strategy",
    href: "/dashboard",
  })),
  ...(FARM_PUBLIC ? pinnacleBosses.filter(isShown) : []).map((b): SearchEntry => ({
    id: b.id,
    title: b.name,
    subtitle: b.notes ?? b.gatingRequirements[0] ?? "",
    category: "Boss",
    href: "/dashboard",
  })),
  ...(FARM_PUBLIC ? META_BUILDS.current : []).map((m): SearchEntry => ({
    id: m.id,
    title: m.name,
    subtitle: m.role,
    category: "Build",
    href: "/dashboard",
  })),
  ...atlasTrapNodes.map((t): SearchEntry => ({
    id: t.id,
    title: `Trap node: ${t.node}`,
    subtitle: t.problem,
    category: "Atlas",
    href: "/atlas",
  })),
  ...biomes.filter(isShown).map((b): SearchEntry => ({
    id: b.id,
    title: `Biome: ${b.name}`,
    subtitle: `${b.gives} — pick ${b.recommendedPick}`,
    category: "Atlas",
    href: "/atlas",
  })),
  ...glossary.map((g): SearchEntry => ({
    id: g.id,
    title: g.term,
    subtitle: g.short,
    category: "Glossary",
    href: "/checklist",
  })),
  ...[...primerFacts, ...oneZeroChanges].filter(isShown).map((f): SearchEntry => ({
    id: f.id,
    title: f.topic,
    subtitle: f.detail,
    category: "Checklist",
    href: "/checklist",
  })),
  ...commonMistakes.filter((m) => isShown(m) && (FARM_PUBLIC || m.appliesToStage.some((s) => s !== "dashboard"))).map((m): SearchEntry => ({
    id: m.id,
    title: m.title,
    subtitle: m.description,
    category: "Mistake",
    href: hrefForMistake(m.appliesToStage),
  })),
]);

/** Is `href`'s page already open? A query in it (`?mechanic=`) has to match too. */
export function onPage(href: string, at: { pathname: string; search: string }): boolean {
  const [path = "", query] = href.split("?");
  return at.pathname.replace(/\/$/, "").endsWith(path) && (!query || at.search === `?${query}`);
}
