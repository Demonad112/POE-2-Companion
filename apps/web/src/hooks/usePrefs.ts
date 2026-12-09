"use client";

import { useCallback } from "react";
import { usePersistedState } from "./usePersistedState";
import { getPrefs } from "@/lib/storage";
import type { HomeStart, PlayerStage } from "@/lib/types";

/** Display preferences (home start, Pro detail). Getters and setters only; no UI. */
export function usePrefs() {
  const { state, setState } = usePersistedState();
  const { homeStart, proDetail, playerStage, currentAct, chosenBuildId } = getPrefs(state);

  const setHomeStart = useCallback(
    (value: HomeStart | null) =>
      setState((prev) => ({ ...prev, prefs: { ...prev.prefs, homeStart: value } })),
    [setState]
  );
  const setProDetail = useCallback(
    (value: boolean) => setState((prev) => ({ ...prev, prefs: { ...prev.prefs, proDetail: value } })),
    [setState]
  );

  const setPlayerStage = useCallback(
    (value: PlayerStage | null) => setState((prev) => ({ ...prev, prefs: { ...prev.prefs, playerStage: value } })),
    [setState]
  );
  const setCurrentAct = useCallback(
    (value: number | null) => setState((prev) => ({ ...prev, prefs: { ...prev.prefs, currentAct: value } })),
    [setState]
  );

  const setChosenBuildId = useCallback(
    (value: string | null) => setState((prev) => ({ ...prev, prefs: { ...prev.prefs, chosenBuildId: value } })),
    [setState]
  );

  return { homeStart, proDetail, playerStage, currentAct, chosenBuildId, setChosenBuildId, setHomeStart, setProDetail, setPlayerStage, setCurrentAct };
}
