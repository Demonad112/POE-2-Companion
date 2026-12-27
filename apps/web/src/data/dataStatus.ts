import dataVersion from "../../../../packages/data/generated/version.json";
import engineLock from "../../pob-calc.lock.json";
import type { DetailText } from "@/lib/detailMode";
import { FARM_LIST_PUBLIC, FARM_PUBLIC } from "@/lib/farmAvailability";
import { isHiddenHref } from "@/lib/pageAvailability";
import { comparePatch, patchLine } from "@/lib/patch";
import { BUILDS } from "./starterBuilds";
import { REWARD_COUNT_LABEL } from "./campaign";
import { CHECKED_GAME, CHECKED_SOURCES } from "./checkedGame";

export { CHECKED_GAME, CHECKED_SOURCES };

export const SHIPPED_RELEASE = {
  artifactPatch: dataVersion.gameVersion,
  extractedOn: dataVersion.extractedAt,
  pobVersion: dataVersion.pobVersion,
  engineTag: engineLock.tag,
} as const;

export type DataStatusState = "current" | "partial" | "draft" | "stale" | "archived";

export const STATE_LABEL: Record<DataStatusState, string> = {
  current: "Current",
  partial: "Partial",
  draft: "Draft",
  stale: "Stale",
  archived: "On hold",
};

export interface DataStatusRow {
  id: string;
  label: string;
  state: DataStatusState;
  contentPatch: string;
  note: DetailText;
  href?: string;
  /** Something a player uses is still missing from this part, so "Partial" says so. */
  gap?: boolean;
}

export function gameDataState(
  data: { treeVersion?: string; gameVersion?: string } = dataVersion,
  checkedPatch: string = CHECKED_GAME.patch,
): DataStatusState {
  const tree = patchLine(data.treeVersion?.replace("_", ".") ?? "");
  const checked = patchLine(checkedPatch);
  if (!tree || !checked || tree[0] !== checked[0] || tree[1] !== checked[1] || !data.gameVersion) return "stale";
  return comparePatch(data.gameVersion, checkedPatch) === 0 ? "current" : "partial";
}

export const DATA_STATUS: readonly DataStatusRow[] = [
  {
    id: "paste-import",
    label: "Paste a Path of Building code",
    state: gameDataState(),
    contentPatch: dataVersion.gameVersion,
    note: {
      basic: "Paste a code to check your character against the shipped data.",
      pro: "The passive tree must match the shipped tree for browser PoB calculations. Some estimates are limited by the data and engine coverage.",
    },
    href: "/character",
  },
  {
    id: "link-import",
    label: "Import from a build-site link",
    state: "partial",
    contentPatch: "1.0",
    note: {
      basic: "Try a supported build link. If it fails, paste the Path of Building code.",
      pro: "The deployed proxy supports pobb.in, Maxroll, poe2db, Pastebin and Rentry. Availability depends on the build’s proxy configuration.",
    },
    href: "/character",
  },
  {
    id: "endgame-guides",
    label: "Endgame Checklist and Atlas",
    state: "partial",
    contentPatch: "1.0.1",
    note: {
      basic: "Follow the Checklist into maps, then use Atlas to plan your points.",
      pro: "The progression guide covers 1.0 and the Atlas notes include 1.0.1 changes. The graph is a separate snapshot. See the individual steps for sources and verification.",
    },
    href: "/checklist",
  },
  {
    id: "game-data",
    label: "Passive tree, items and gem data",
    state: gameDataState(),
    contentPatch: dataVersion.gameVersion,
    note: {
      basic: "Character tools use the data snapshot listed above.",
      pro: "The snapshot covers the pinned tree and extracted artifacts. A game hotfix can change rules before the data or browser engine is regenerated.",
    },
  },
  {
    id: "campaign",
    label: "Campaign checklist (Acts 1–6)",
    state: "partial",
    contentPatch: "1.0.0c",
    note: {
      basic: "Track your permanent rewards as you play, through Act 6.",
      pro: `The tracker lists ${REWARD_COUNT_LABEL}. The 1.0 guide-based route and the 1.0.0c currency names have different sources. Three 1.0 guides agree on the final Act 6 reward from Doryani.`,
    },
    href: "/campaign",
  },
  {
    id: "start",
    label: "Start and loot filters",
    state: "current",
    contentPatch: CHECKED_GAME.patch,
    note: {
      basic: "Pick a class and set up an account filter before Act 1.",
      pro: "Start covers the account-follow and FilterBlade sync paths. The linked release notes date the filter version separately.",
    },
    href: "/start",
  },
  {
    id: "builds",
    label: "Build guides and snapshots",
    state: "partial",
    gap: BUILDS.some((b) => b.kind === "guide" && b.inProgress),
    contentPatch: "1.0",
    note: {
      basic: "Start with a campaign guide, or pick a snapshot at your level to compare gear.",
      pro: "Starter results link to creator-authored leveling paths. The supplied PoB files are indexed by their recorded stage and level.",
    },
    href: "/builds",
  },
  {
    id: "trade",
    label: "Trade search",
    state: "current",
    contentPatch: "1.0.0",
    note: {
      basic: "Make a search for the item and mods you want.",
      pro: "The trade stat snapshot supplies stat IDs for query links. Prices are shown on the trade site.",
    },
    href: "/trade",
  },
  {
    id: "farm",
    label: FARM_PUBLIC ? "Farm planner" : "Farming strategies",
    state: FARM_PUBLIC ? "partial" : "current",
    contentPatch: "1.0",
    note: {
      basic: FARM_PUBLIC ? "Check each strategy’s patch and sources." : "Ten strategies, ranked from the 1.0 tier lists.",
      pro: "Strategy rankings and planner mechanics have separate review dates.",
    },
    href: FARM_PUBLIC || FARM_LIST_PUBLIC ? "/dashboard" : undefined,
  },
];

/** The state word beside a part, or null: "Partial" with nothing missing only reads as unfinished. */
export const stateWord = (row: DataStatusRow): string | null => (row.state === "partial" && !row.gap ? null : STATE_LABEL[row.state]);

/** The parts the site lists: a hidden one isn't named at all. */
export const SHOWN_STATUS = DATA_STATUS.filter((row) => row.state !== "archived" && !isHiddenHref(row.href ?? ""));
