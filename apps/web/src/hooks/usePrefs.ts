"use client";

import { useCallback, useEffect } from "react";
import { usePersistedState } from "./usePersistedState";
import { getPrefs } from "@/lib/storage";
import { setDetailMode, useDetailMode } from "@/lib/detailMode";
import type { HomeStart, PlayerStage } from "@/lib/types";

/** Display preferences (home start, Pro detail — backed by the site-wide detail mode). Getters and setters only; no UI. */
export function usePrefs() {
  const { state, setState } = usePersistedState();
  const { homeStart, proDetail: legacyProDetail, playerStage, currentAct, chosenBuildId } = getPrefs(state);
  // One switch site-wide: `proDetail` now mirrors the Basic/Pro detail mode (PR #106). A stored legacy Pro choice
  // moves over once, then the old flag is cleared so it can't fight the new one.
  const proDetail = useDetailMode() === "pro";
  useEffect(() => {
    if (!legacyProDetail) return;
    setDetailMode("pro");
    setState((prev) => ({ ...prev, prefs: { ...prev.prefs, proDetail: false } }));
  }, [legacyProDetail, setState]);

  const setHomeStart = useCallback(
    (value: HomeStart | null) =>
      setState((prev) => ({ ...prev, prefs: { ...prev.prefs, homeStart: value } })),
    [setState]
  );
  const setProDetail = useCallback((value: boolean) => setDetailMode(value ? "pro" : "basic"), []);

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
