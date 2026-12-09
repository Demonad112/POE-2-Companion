"use client";

import { useCallback, useMemo } from "react";
import { usePersistedState } from "./usePersistedState";

/** Campaign step ticks. Own slice of the saved state, so endgame checklist counts never include them. */
export function useCampaignProgress() {
  const { state, setState } = usePersistedState();
  const doneStepIds = state.campaign?.doneStepIds;
  const done = useMemo(() => new Set(doneStepIds ?? []), [doneStepIds]);

  const toggle = useCallback(
    (id: string) =>
      setState((prev) => {
        const set = new Set(prev.campaign?.doneStepIds ?? []);
        if (set.has(id)) set.delete(id);
        else set.add(id);
        return { ...prev, campaign: { doneStepIds: Array.from(set) } };
      }),
    [setState],
  );

  return { done, toggle };
}
