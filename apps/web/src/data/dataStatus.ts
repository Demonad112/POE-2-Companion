import type { SourceRef } from "@/lib/types";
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

const site = (note: string): SourceRef => ({ sourceDoc: "site-status", asOfPatch: "0.5.5", verified: "confirmed", note });

/**
 * "What works on day one" (F2). Edit this file alone to change the list on Home and What's new.
 * States describe this site as shipped; update them when a stage ships or the 1.0 data lands.
 * Never state a 1.0 game number here.
 */
export const DATA_STATUS: DataStatusRow[] = [
  {
    id: "paste-import",
    label: "Paste a Path of Building code",
    state: "limited",
    note: "Works. A 1.0 character loads with a notice; some checks stay off until the 1.0 data update.",
    href: "/character",
    source: site("Tree-version gate and engine refusal are unchanged."),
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
    state: "pending",
    note: "Updated once Path of Building 2 supports 1.0.",
    href: "/whats-new",
    source: site("Regenerated with the PoB2 and engine bump."),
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
