"use client";

import { useCallback, useMemo, useState } from "react";
import { RELIQUARY_CARD_IDS } from "@/data/reliquary";
import { claimCards, resetCards, setPick as withPick, undoClaim, undoReset } from "@/lib/campaignSlice";
import { reliquaryTotals } from "@/lib/reliquaryTotals";
import type { PersistedState, Picks } from "@/lib/types";
import { useCampaignProgress } from "./useCampaignProgress";
import { usePersistedState } from "./usePersistedState";

const NO_PICKS: Picks = {};

/**
 * The Reliquary's saved state, over the same ticks as the Campaign checklist. `lit` also holds route and bench ticks;
 * `totals` and `reset` only ever touch the 26 cards.
 */
export function useReliquary() {
  const { state, setState } = usePersistedState();
  const { done: lit, toggle } = useCampaignProgress();
  const picks = state.campaign?.picks ?? NO_PICKS;
  const totals = useMemo(() => reliquaryTotals(lit, picks), [lit, picks]);
  const [revert, setRevert] = useState<((s: PersistedState) => PersistedState) | null>(null);

  /** `choice` is the pick's place in `card.choices`, `option` its option's index; `null` clears the pick. */
  const setPick = useCallback(
    (id: string, choice: number, option: number | null) => setState((prev) => withPick(prev, id, choice, option)),
    [setState],
  );

  /** Claims one card or a whole act. Picks are left as they are. */
  const claim = useCallback((ids: readonly string[]) => {
    setState((before) => {
      setRevert(() => (s: PersistedState) => undoClaim(s, before, ids));
      return claimCards(before, ids);
    });
  }, [setState]);

  /** Unticks the 26 cards and clears their picks. */
  const reset = useCallback(() => {
    setState((before) => {
      setRevert(() => (s: PersistedState) => undoReset(s, before, RELIQUARY_CARD_IDS));
      return resetCards(before, RELIQUARY_CARD_IDS);
    });
  }, [setState]);

  /** Takes back the last `claim` or `reset` made here; `null` when there is none. */
  const undo = useMemo(
    () =>
      revert &&
      (() => {
        setState(revert);
        setRevert(null);
      }),
    [revert, setState],
  );

  return { lit, picks, totals, toggle, setPick, claim, reset, undo };
}
