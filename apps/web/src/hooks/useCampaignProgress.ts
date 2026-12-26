"use client";

import { useCallback, useMemo } from "react";
import { toggleStep } from "@/lib/campaignSlice";
import { usePersistedState } from "./usePersistedState";

/** Campaign step ticks. Own slice of the saved state, so endgame checklist counts never include them. */
export function useCampaignProgress() {
  const { state, setState } = usePersistedState();
  const doneStepIds = state.campaign?.doneStepIds;
  /** In tick order, newest last. */
  const done = useMemo(() => new Set(doneStepIds ?? []), [doneStepIds]);
  const toggle = useCallback((id: string) => setState((prev) => toggleStep(prev, id)), [setState]);

  return { done, toggle };
}
