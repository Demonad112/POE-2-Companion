"use client";

import { usePersistedState } from "@/hooks/usePersistedState";
import { recentCharacters } from "@/lib/recentCharacters";
import { useLocalStore } from "@/lib/localStore";
import { countIn } from "@/lib/progressCount";

/**
 * One line of live state in a Home module card's foot, read from what this
 * browser saved. Totals and names come in as props (counted from the guide data by the
 * server page), so the guide data stays out of the home bundle.
 */
export type ToolStatusProps =
  | { tool: "campaign"; stepIds: string[] }
  | { tool: "checklist"; stepIds: string[] }
  | { tool: "atlas"; atlasIds: string[] }
  | { tool: "dashboard"; strategyNames: Record<string, string> }
  | { tool: "character" };

function useStatus(props: ToolStatusProps): { text: string; active: boolean } {
  const { state } = usePersistedState();
  const recents = useLocalStore(recentCharacters);

  switch (props.tool) {
    case "campaign":
    case "checklist": {
      const saved = props.tool === "campaign" ? (state.campaign?.doneStepIds ?? []) : state.checklist.completedStepIds;
      const done = countIn(props.stepIds, saved);
      return { text: `${done} / ${props.stepIds.length} steps`, active: done > 0 };
    }
    case "atlas": {
      const { allocatedClusterIds, allocatedForkIds } = state.atlas;
      const done = countIn(props.atlasIds, [...allocatedClusterIds, ...allocatedForkIds]);
      return { text: `${done} / ${props.atlasIds.length} across all Atlas lists`, active: done > 0 };
    }
    case "dashboard": {
      const id = state.dashboard.pinnedStrategyId;
      const name = id ? props.strategyNames[id] : undefined;
      return name ? { text: `Pinned: ${name}`, active: true } : { text: "Pick a strategy", active: false };
    }
    case "character": {
      const last = recents[0];
      if (!last) return { text: "No character imported yet", active: false };
      // The grade at import when it was kept; rows saved before that show the level.
      const detail = last.grade ? ` · ${last.grade}` : last.level === null ? "" : ` · Lv\u00a0${last.level}`;
      return { text: `Last import: ${last.name}${detail}`, active: true };
    }
  }
}

/** The live state as the count in a Home module card's foot (`data-tool-status` names the tool for tests). */
export function ToolStatus(props: ToolStatusProps) {
  const { text, active } = useStatus(props);
  return (
    <span className={active ? "min-w-0 break-words text-accent" : "min-w-0 break-words"} data-tool-status={props.tool}>
      {text}
    </span>
  );
}
