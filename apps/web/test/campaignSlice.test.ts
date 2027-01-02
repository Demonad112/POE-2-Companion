import { describe, expect, it } from "vitest";
import { RELIQUARY_CARD_IDS } from "@/data/reliquary";
import { claimCards, resetCards, setPick, setStepDone, undoClaim, undoReset } from "@/lib/campaignSlice";
import { applyImport, buildExport, parseImport } from "@/lib/progressTransfer";
import { defaultState, parsePersisted } from "@/lib/storage";
import type { PersistedState } from "@/lib/types";

const CARDS = RELIQUARY_CARD_IDS;
const [A, B] = [CARDS[0]!, CARDS[1]!];
const ROUTE = "campaign-a5-some-route";
const TATTOOS = "campaign-a4-tattoos";
const state = (campaign?: PersistedState["campaign"]): PersistedState => ({ ...defaultState(), ...(campaign ? { campaign } : {}) });

describe("campaign ticks and picks", () => {
  it("toggles a step without dropping picks, newest last", () => {
    const s = state({ doneStepIds: [A], picks: { [TATTOOS]: [1] } });
    expect(setStepDone(s, B, true).campaign).toEqual({ doneStepIds: [A, B], picks: { [TATTOOS]: [1] } });
    expect(setStepDone(s, A, false).campaign).toEqual({ doneStepIds: [], picks: { [TATTOOS]: [1] } });
    expect(setStepDone(state(), A, true).campaign).toEqual({ doneStepIds: [A] });
  });

  it("sets, changes and clears a pick per group", () => {
    let s = setPick(state(), TATTOOS, 2, 1);
    expect(s.campaign).toEqual({ doneStepIds: [], picks: { [TATTOOS]: [null, null, 1] } });
    s = setPick(s, TATTOOS, 0, 0);
    expect(s.campaign!.picks).toEqual({ [TATTOOS]: [0, null, 1] });
    expect(setPick(s, TATTOOS, 0, 0)).toBe(s);
    s = setPick(setPick(s, TATTOOS, 0, null), TATTOOS, 2, null);
    expect(s.campaign).toEqual({ doneStepIds: [] });
  });

  it("claims all 26 and takes it back, leaving later ticks alone", () => {
    const before = state({ doneStepIds: [ROUTE, B] });
    const claimed = claimCards(before, CARDS);
    expect(claimed.campaign!.doneStepIds).toHaveLength(27);
    expect(claimed.campaign!.doneStepIds.slice(0, 2)).toEqual([ROUTE, B]);
    expect(claimCards(claimed, CARDS)).toBe(claimed);
    expect(undoClaim(setStepDone(claimed, "bench", true), before, CARDS).campaign).toEqual({ doneStepIds: [ROUTE, B, "bench"] });
  });

  it("resets only the cards, and takes it back with picks and order", () => {
    const before = state({ doneStepIds: [A, ROUTE, B], picks: { [TATTOOS]: [1] } });
    const reset = resetCards(before, CARDS);
    expect(reset.campaign).toEqual({ doneStepIds: [ROUTE] });
    expect(resetCards(reset, CARDS)).toBe(reset);
    expect(undoReset(reset, before, CARDS)).toEqual(before);
    // Ticked, unticked and picked in between: all kept.
    const later = setPick(setStepDone(setStepDone(reset, "bench", true), ROUTE, false), TATTOOS, 0, 0);
    expect(undoReset(later, before, CARDS).campaign).toEqual({ doneStepIds: [A, B, "bench"], picks: { [TATTOOS]: [0] } });
  });
});

describe("saved picks", () => {
  const load = (campaign: unknown) => parsePersisted(JSON.stringify({ ...defaultState(), campaign })).campaign;

  it("loads an old save unchanged and keeps picks through a reload", () => {
    expect(load({ doneStepIds: [A] })).toEqual({ doneStepIds: [A] });
    const saved = { doneStepIds: [A], picks: { [TATTOOS]: [1, null, 0] } };
    expect(load(saved)).toEqual(saved);
  });

  it("drops malformed picks, keeps the ticks", () => {
    expect(load({ doneStepIds: [A], picks: { x: "1", y: [-1], z: [1.5], ok: [0] } })).toEqual({ doneStepIds: [A], picks: { ok: [0] } });
    expect(load({ doneStepIds: [A], picks: [1] })).toEqual({ doneStepIds: [A] });
  });

  const reimport = (s: PersistedState) => {
    const r = parseImport(JSON.stringify(buildExport(s)));
    if (!r.ok) throw new Error(r.error);
    return r.data;
  };

  it("exports and imports picks, and still reads a file without them", () => {
    const s = state({ doneStepIds: [A], picks: { [TATTOOS]: [1] } });
    expect(reimport(s).campaign).toEqual(s.campaign);
    expect(applyImport(state(), reimport(s), "replace").campaign).toEqual(s.campaign);
    const old = reimport(state({ doneStepIds: [B] }));
    expect(old.campaign).toEqual({ doneStepIds: [B] });
    expect(applyImport(s, old, "merge").campaign).toEqual({ doneStepIds: [A, B], picks: { [TATTOOS]: [1] } });
    expect(applyImport(s, old, "replace").campaign).toEqual({ doneStepIds: [B] });
  });

  it("merges picks a group at a time, the file winning", () => {
    const own = state({ doneStepIds: [], picks: { [TATTOOS]: [0, 0], x: [1] } });
    const file = reimport(state({ doneStepIds: [], picks: { [TATTOOS]: [1, null, 1] } }));
    expect(applyImport(own, file, "merge").campaign!.picks).toEqual({ [TATTOOS]: [1, 0, 1], x: [1] });
  });

  it.each([{ x: "1" }, { x: [-1] }, { x: [0.5] }, [1], "a", { x: Array(11).fill(0) }])("rejects a file with bad picks: %j", (picks) => {
    const file = buildExport(state({ doneStepIds: [] }));
    expect(parseImport(JSON.stringify({ ...file, data: { ...file.data, campaign: { doneStepIds: [], picks } } })).ok).toBe(false);
  });
});
