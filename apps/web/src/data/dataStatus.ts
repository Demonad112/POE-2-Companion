import type { SourceRef } from "@/lib/types";
import dataVersion from "../../../../packages/data/generated/version.json";
import { LIVE_PATCH } from "@/lib/constants";
import { REWARD_COUNT_LABEL } from "./campaign";

/** How ready a part of the site is. Always shown as a word, never colour alone. */
export type DataStatusState = "ready" | "draft" | "pending" | "limited" | "reference" | "new";

export const STATE_LABEL: Record<DataStatusState, string> = {
  ready: "Ready",
  draft: "Draft",
  pending: "Pending",
  limited: "Limited",
  reference: "0.5 reference",
  new: "New",
};

export interface DataStatusRow {
  id: string;
  label: string;
  state: DataStatusState;
  /** One plain sentence on what the state means for the player. */
  note?: string;
  href?: string;
  source: SourceRef;
}

const site = (note: string, asOfPatch = "0.5.5"): SourceRef => ({ sourceDoc: "site-status", asOfPatch, verified: "confirmed", note });

interface ShippedData {
  treeVersion?: string;
  pobVersion?: string;
  extractedAt?: string;
}

/** "1_0" or "1.0.0" → "1.0". Null when it doesn't start with a major.minor line. */
function line(v: string | undefined): string | null {
  const m = v?.trim().match(/^(\d+)[._](\d+)/);
  return m ? `${m[1]}.${m[2]}` : null;
}

/**
 * F1: whether the shipped data covers the live patch. Ready when the passive tree in `version.json` is on the live
 * patch's major.minor line, pending otherwise, so the status rows follow the data instead of being edited by hand.
 */
export function gameDataState(data: ShippedData = dataVersion, livePatch: string = LIVE_PATCH): "ready" | "pending" {
  const tree = line(data.treeVersion);
  return tree !== null && tree === line(livePatch) ? "ready" : "pending";
}

const GAME_DATA_STATE = gameDataState();
const DATA = dataVersion as ShippedData;
const TREE_LINE = line(DATA.treeVersion) ?? "current";

/**
 * "What works on day one" (F2). Edit this file alone to change the list on Home and What's new.
 * States describe this site as shipped; update them when a stage ships. The import and game-data rows follow
 * `version.json` (`gameDataState`), so a data update moves them without an edit here.
 * Never state a 1.0 game number here.
 */
export const DATA_STATUS: DataStatusRow[] = [
  {
    id: "paste-import",
    label: "Paste a Path of Building code",
    state: GAME_DATA_STATE === "ready" ? "ready" : "limited",
    note:
      GAME_DATA_STATE === "ready"
        ? `Every check runs on a ${TREE_LINE} character: defence, damage, gear, gems and the passive tree.`
        : "Works. A character on the new patch loads with a notice; some checks stay off until the data update.",
    href: "/character",
    source: site("Follows the game-data row; the tree-version gate and engine refusal are unchanged.", "1.0"),
  },
  {
    id: "link-import",
    label: "Import from a build-site link",
    state: "ready",
    note: "pobb.in, Maxroll, poe2db, Pastebin and Rentry links.",
    href: "/character",
    source: site("Needs the proxy variable set at build time."),
  },
  {
    id: "endgame-guides",
    label: "Endgame checklist, Atlas and Farm guides",
    state: "reference",
    note: "Written for 0.5.5. The checklist's 1.0 changes list shows what 1.0 overturned, like how you earn Atlas points; the rest isn't checked against 1.0 yet.",
    href: "/checklist",
    source: site("Rows carry their own patch and verification labels. The 1.0 changes list was added Dec 2026."),
  },
  {
    id: "game-data",
    label: "Passive tree, items and gem data",
    state: GAME_DATA_STATE,
    note:
      GAME_DATA_STATE === "ready"
        ? `${TREE_LINE} data from Path of Building 2 ${DATA.pobVersion}, extracted ${DATA.extractedAt}.`
        : "Updated once Path of Building 2 supports the new patch.",
    href: "/whats-new",
    source: site("State and note come from packages/data/generated/version.json.", "1.0"),
  },
  {
    id: "campaign",
    label: "Campaign checklist (Acts 1-6)",
    state: "draft",
    note: `All ${REWARD_COUNT_LABEL} and the Act 5 route, checked against 1.0 guide sites. The Act 6 route comes after a live run.`,
    href: "/campaign",
    source: site("Rewards and Act 5 route rebuilt for 1.0; not yet checked on a live run."),
  },
];
