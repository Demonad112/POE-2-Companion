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
  const { done: lit, setDone } = useCampaignProgress();
  const picks = state.campaign?.picks ?? NO_PICKS;
  const totals = useMemo(() => reliquaryTotals(lit, picks), [lit, picks]);
  const [revert, setRevert] = useState<((s: PersistedState) => PersistedState) | null>(null);

  /** `choice` is the pick's place in `card.choices`, `option` its option's index; `null` clears the pick. */
  const setPick = useCallback(
    (id: string, choice: number, option: number | null) => setState((prev) => withPick(prev, id, choice, option)),
    [setState],
  );

  /** Claims one card or a whole act. Picks are left as they are. */
  const claim = useCallback(async (ids: readonly string[]) => {
    const result = await setState((before) => claimCards(before, ids));
    if (result.ok && result.state !== result.before) {
      setRevert(() => (s: PersistedState) => undoClaim(s, result.before, ids));
    }
    return result;
  }, [setState]);

  /** Unticks the 26 cards and clears their picks. */
  const reset = useCallback(async () => {
    const result = await setState((before) => resetCards(before, RELIQUARY_CARD_IDS));
    if (result.ok && result.state !== result.before) {
      setRevert(() => (s: PersistedState) => undoReset(s, result.before, RELIQUARY_CARD_IDS));
    }
    return result;
  }, [setState]);

  /** Takes back the last `claim` or `reset` made here; `null` when there is none. */
  const undo = useMemo(
    () =>
      revert &&
      (async () => {
        const result = await setState(revert);
        if (result.ok) setRevert(null);
        return result;
      }),
    [revert, setState],
  );

  return { lit, picks, totals, setDone, setPick, claim, reset, undo };
}
