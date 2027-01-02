"use client";

import { useCallback, useMemo } from "react";
import { setStepDone } from "@/lib/campaignSlice";
import { usePersistedState } from "./usePersistedState";

/** Campaign step ticks. Own slice of the saved state, so endgame checklist counts never include them. */
export function useCampaignProgress() {
  const { state, setState } = usePersistedState();
  const doneStepIds = state.campaign?.doneStepIds;
  /** In tick order, newest last. */
  const done = useMemo(() => new Set(doneStepIds ?? []), [doneStepIds]);
  const setDone = useCallback((id: string, checked: boolean) => setState((prev) => setStepDone(prev, id, checked)), [setState]);

  return { done, setDone };
}
