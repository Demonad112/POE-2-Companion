import { setChecked } from "@/lib/progressCount";
import type { Picks, PersistedState } from "@/lib/types";

/** Changes to the saved campaign slice. Pure. Each returns the state it was given when nothing changes. */

type Slice = NonNullable<PersistedState["campaign"]>;
const slice = (s: PersistedState): Slice => s.campaign ?? { doneStepIds: [] };

/** `picks` is left out when empty, so a save without picks looks as it did before they existed. */
function withSlice(s: PersistedState, doneStepIds: string[], picks: Picks | undefined): PersistedState {
  return { ...s, campaign: { doneStepIds, ...(picks && Object.keys(picks).length > 0 ? { picks } : {}) } };
}

export function setStepDone(s: PersistedState, id: string, checked: boolean): PersistedState {
  const { doneStepIds, picks } = slice(s);
  const next = setChecked(doneStepIds, id, checked);
  return next === doneStepIds ? s : withSlice(s, next, picks);
}

/** Picks option `option` in the card's group `group`; `null` clears it. */
export function setPick(s: PersistedState, id: string, group: number, option: number | null): PersistedState {
  const { doneStepIds, picks = {} } = slice(s);
  const prev = Object.hasOwn(picks, id) ? picks[id]! : [];
  if ((prev[group] ?? null) === option) return s;
  const next = Array.from({ length: Math.max(prev.length, group + 1) }, (_, i) => (i === group ? option : (prev[i] ?? null)));
  const rest = Object.fromEntries(Object.entries(picks).filter(([k]) => k !== id));
  return withSlice(s, doneStepIds, next.some((p) => p !== null) ? { ...rest, [id]: next } : rest);
}

export function claimCards(s: PersistedState, ids: readonly string[]): PersistedState {
  const { doneStepIds, picks } = slice(s);
  const missing = ids.filter((id) => !doneStepIds.includes(id));
  return missing.length ? withSlice(s, [...doneStepIds, ...missing], picks) : s;
}

/** Unticks the given cards and clears their picks. Every other tick stays. */
export function resetCards(s: PersistedState, ids: readonly string[]): PersistedState {
  const { doneStepIds, picks = {} } = slice(s);
  if (!ids.some((id) => doneStepIds.includes(id) || Object.hasOwn(picks, id))) return s;
  return withSlice(
    s,
    doneStepIds.filter((id) => !ids.includes(id)),
    Object.fromEntries(Object.entries(picks).filter(([id]) => !ids.includes(id))),
  );
}

/** Takes back a `claimCards`: unticks what it added. `before` is the state it was called on. */
export function undoClaim(s: PersistedState, before: PersistedState, ids: readonly string[]): PersistedState {
  const had = slice(before).doneStepIds;
  const added = ids.filter((id) => !had.includes(id));
  const { doneStepIds, picks } = slice(s);
  const left = doneStepIds.filter((id) => !added.includes(id));
  return left.length === doneStepIds.length ? s : withSlice(s, left, picks);
}

/** Takes back a `resetCards`: its ticks and picks return in their old order; anything ticked or picked since stays. */
export function undoReset(s: PersistedState, before: PersistedState, ids: readonly string[]): PersistedState {
  const old = slice(before);
  const now = slice(s);
  const back = old.doneStepIds.filter((id) => ids.includes(id) || now.doneStepIds.includes(id));
  const oldPicks = Object.fromEntries(Object.entries(old.picks ?? {}).filter(([id]) => ids.includes(id)));
  return withSlice(s, [...new Set([...back, ...now.doneStepIds])], { ...oldPicks, ...now.picks });
}
