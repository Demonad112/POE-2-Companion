"use client";

import { useCallback } from "react";
import { setChecked } from "@/lib/progressCount";
import { usePersistedState } from "./usePersistedState";

export function actionItemKey(stepId: string, index: number) {
  return `${stepId}::${index}`;
}

/**
 * Ticking steps and sub-steps, without the roadmap data. The home page only
 * needs these, and importing the roadmap for them shipped the whole guide to
 * a page that shows one step of it.
 */
export function useChecklistActions() {
  const { state, setState } = usePersistedState();
  const { completedStepIds, completedActionItemKeys } = state.checklist;

  const setStepComplete = useCallback(
    (stepId: string, checked: boolean) => setState((prev) => {
      const ids = prev.checklist.completedStepIds;
      const next = setChecked(ids, stepId, checked);
      return next === ids ? prev : { ...prev, checklist: { ...prev.checklist, completedStepIds: next } };
    }),
    [setState]
  );

  const setActionItemComplete = useCallback(
    (key: string, checked: boolean) => setState((prev) => {
      const ids = prev.checklist.completedActionItemKeys;
      const next = setChecked(ids, key, checked);
      return next === ids ? prev : { ...prev, checklist: { ...prev.checklist, completedActionItemKeys: next } };
    }),
    [setState]
  );

  const isActionItemComplete = useCallback(
    (key: string) => completedActionItemKeys.includes(key),
    [completedActionItemKeys]
  );

  return { completedStepIds, setStepComplete, setActionItemComplete, isActionItemComplete };
}
