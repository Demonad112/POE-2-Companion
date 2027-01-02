import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const KEY = "poe2-endgame-companion:v1";
const COPY = `${KEY}:unreadable`;

function fakeStorage(seed: Record<string, string> = {}, refuse = false) {
  const data = new Map(Object.entries(seed));
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: vi.fn((k: string, v: string) => {
      if (refuse) throw new DOMException("full", "QuotaExceededError");
      data.set(k, v);
    }),
  };
}

const load = async (storage: ReturnType<typeof fakeStorage>) => {
  vi.stubGlobal("window", { localStorage: storage });
  vi.resetModules();
  return {
    main: await import("../src/lib/storage"),
    local: await import("../src/lib/localStore"),
    guard: await import("../src/lib/saveGuard"),
  };
};

const tick = (prev: import("../src/lib/types").PersistedState) => ({
  ...prev,
  checklist: { ...prev.checklist, completedStepIds: [...prev.checklist.completedStepIds, "s1"] },
});

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());

describe("a refused save", () => {
  it("keeps the saved state on screen and reports the refusal", async () => {
    const { main, guard } = await load(fakeStorage({}, true));
    const failed = vi.fn();
    guard.subscribeSaveFailed(failed);
    expect(await main.setPersistedState(tick)).toMatchObject({ ok: false });
    expect(main.getSnapshot().checklist.completedStepIds).toEqual([]);
    expect(guard.saveFailed()).toBe(true);
    await Promise.resolve();
    expect(failed).toHaveBeenCalledTimes(1);
    await main.setPersistedState(tick);
    await Promise.resolve();
    expect(failed).toHaveBeenCalledTimes(1); // one warning, not one per save
  });

  it("does not write from a cached snapshot when the browser blocks a fresh read", async () => {
    const saved = '{"checklist":{"completedStepIds":["earlier"]}}';
    const storage = fakeStorage({ [KEY]: saved });
    const getItem = storage.getItem;
    const { main, guard } = await load(storage);
    expect(main.getSnapshot().checklist.completedStepIds).toEqual(["earlier"]);
    storage.getItem = () => { throw new DOMException("blocked", "SecurityError"); };
    expect(await main.setPersistedState(tick)).toMatchObject({ ok: false });
    expect(main.getSnapshot().checklist.completedStepIds).toEqual(["earlier"]);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(guard.saveFailed()).toBe(true);
    storage.getItem = getItem;
  });

  it("is reported for the other stores too", async () => {
    const { local, guard } = await load(fakeStorage({}, true));
    const store = local.createLocalStore<string[]>("poe2-test", [], Array.isArray);
    store.set((v) => [...v, "a"]);
    expect(store.get()).toEqual(["a"]);
    expect(guard.saveFailed()).toBe(true);
  });

  it("is not reported when saving works", async () => {
    const { main, guard } = await load(fakeStorage());
    await main.setPersistedState(tick);
    expect(guard.saveFailed()).toBe(false);
  });
});

describe("unreadable saved data", () => {
  it.each(["{not json", "[1,2]", '"text"'])("is copied once before it is replaced: %s", async (raw) => {
    const storage = fakeStorage({ [KEY]: raw });
    const { main } = await load(storage);
    await main.setPersistedState(tick);
    expect(storage.data.get(COPY)).toBe(raw);
    expect(storage.data.get(KEY)).not.toBe(raw);
    expect(storage.setItem.mock.calls.filter(([k]) => k === COPY)).toHaveLength(1);
  });

  it("never overwrites an existing copy", async () => {
    const storage = fakeStorage({ [KEY]: "{newer junk", [COPY]: "{first" });
    const { main } = await load(storage);
    await main.setPersistedState(tick);
    expect(storage.data.get(COPY)).toBe("{first");
  });

  it("is left in place when it cannot be copied", async () => {
    const storage = fakeStorage({ [KEY]: "{not json" }, true);
    storage.setItem.mockImplementationOnce(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    storage.setItem.mockImplementation((k, v) => void storage.data.set(k, v));
    const { main, guard } = await load(storage);
    await main.setPersistedState(tick);
    expect(storage.data.get(KEY)).toBe("{not json");
    expect(main.getSnapshot().checklist.completedStepIds).toEqual([]);
    expect(guard.saveFailed()).toBe(true);
  });

  it("is copied for the other stores, whether it fails to parse or has the wrong shape", async () => {
    for (const raw of ["{not json", '{"a":1}']) {
      const storage = fakeStorage({ "poe2-test": raw });
      const { local } = await load(storage);
      const store = local.createLocalStore<string[]>("poe2-test", [], Array.isArray);
      store.set((v) => [...v, "a"]);
      expect(storage.data.get("poe2-test:unreadable")).toBe(raw);
    }
  });

  it("makes no copy of data it can read", async () => {
    const storage = fakeStorage({ [KEY]: '{"checklist":{"completedStepIds":["a"]}}' });
    const { main } = await load(storage);
    await main.setPersistedState(tick);
    expect(storage.data.has(COPY)).toBe(false);
  });
});

describe("saved data with a damaged part", () => {
  const good = { checklist: { completedStepIds: ["a"], completedActionItemKeys: [] } };
  const row = {
    at: "2026-10-01T00:00:00.000Z", updatedUtc: null, key: "a/b", level: 90, life: 1, energyShield: 1, ward: 0,
    armour: 1, evasion: 1, pool: 2, ehp: 3, fire: 75, cold: 75, lightning: 75, chaos: 0, dps: 1, weakestHit: 1, passives: 1,
  };

  it.each<[string, Record<string, unknown>]>([
    ["checklist", { ...good, checklist: "corrupt" }],
    ["a ticked step", { checklist: { completedStepIds: ["a", 7] } }],
    ["hideCompleted", { checklist: { ...good.checklist, hideCompleted: "yes" } }],
    ["highestTier", { checklist: { ...good.checklist, highestTier: "12" } }],
    ["atlas", { ...good, atlas: [] }],
    ["atlas forks", { ...good, atlas: { allocatedClusterIds: ["c1"], allocatedForkIds: "bad" } }],
    ["dashboard", { ...good, dashboard: 4 }],
    ["a quiz answer", { ...good, dashboard: { lastQuizAnswers: { q1: "a", q2: 3 } } }],
    ["the pinned strategy", { ...good, dashboard: { lastQuizAnswers: {}, pinnedStrategyId: 9 } }],
    ["character", { ...good, character: "x" }],
    ["the history list", { ...good, character: { snapshots: { 0: row } } }],
    ["a history row", { ...good, character: { snapshots: [row, { junk: true }] } }],
    ["farm", { ...good, farm: "x" }],
    ["farm loadouts", { ...good, farm: { loadouts: [] } }],
    ["gems", { ...good, gems: [1] }],
    ["campaign", { ...good, campaign: "x" }],
    ["campaign steps", { ...good, campaign: { doneStepIds: "campaign-a" } }],
    ["a bonus pick", { ...good, campaign: { doneStepIds: [], picks: { a: [0], b: "1" } } }],
    ["prefs", { ...good, prefs: "x" }],
    ["a preference", { ...good, prefs: { proDetail: "yes" } }],
  ])("is copied before the part is dropped: %s", async (_part, save) => {
    const raw = JSON.stringify(save);
    const storage = fakeStorage({ [KEY]: raw });
    const { main, guard } = await load(storage);
    await main.setPersistedState(tick);
    expect(storage.data.get(COPY)).toBe(raw);
    expect(storage.data.get(KEY)).not.toBe(raw);
    expect(guard.saveFailed()).toBe(false);
  });

  it("is left in place when it cannot be copied", async () => {
    const raw = JSON.stringify({ ...good, atlas: "corrupt" });
    const storage = fakeStorage({ [KEY]: raw });
    storage.setItem.mockImplementationOnce(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const { main, guard } = await load(storage);
    await main.setPersistedState(tick);
    expect(storage.data.get(KEY)).toBe(raw);
    expect(main.getSnapshot().checklist.completedStepIds).toEqual(["a"]);
    expect(guard.saveFailed()).toBe(true);
  });

  // Missing parts, older rows, another version's extra fields or retired choices: nothing the player had is lost.
  it.each<[string, Record<string, unknown>]>([
    ["missing optional parts", good],
    ["an old version with unversioned history", { ...good, version: 0, character: { snapshots: [row] } }],
    ["fields this version does not know", { ...good, version: 9, futureOnly: { x: 1 } }],
    ["a choice this version does not offer", { ...good, prefs: { homeStart: "retired", currentAct: 9 } }],
    ["empty parts written as null", { ...good, farm: null, prefs: { homeStart: null }, checklist: { ...good.checklist, highestTier: null } }],
  ])("is not what this is: %s", async (_what, save) => {
    const storage = fakeStorage({ [KEY]: JSON.stringify(save) });
    const { main } = await load(storage);
    await main.setPersistedState(tick);
    expect(storage.data.has(COPY)).toBe(false);
  });

  it("is not what a full save this version wrote looks like", async () => {
    const storage = fakeStorage();
    const { main } = await load(storage);
    await main.setPersistedState((s) => ({
      ...tick(s),
      character: { snapshots: [{ ...row, schema: 2 }] },
      farm: { loadouts: {}, current: "abyss-amanamu", view: "full" },
      gems: { maxSupportTier: null },
      campaign: { doneStepIds: ["campaign-a"], picks: { "campaign-a": [0, null] } },
      prefs: { homeStart: "character", playerStage: "maps", currentAct: null, chosenBuildId: null, proDetail: true },
    }));
    const raw = storage.data.get(KEY)!;
    const again = fakeStorage({ [KEY]: raw });
    const second = await load(again);
    await second.main.setPersistedState(tick);
    expect(again.data.has(COPY)).toBe(false);
  });
});
