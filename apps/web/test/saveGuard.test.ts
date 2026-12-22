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
  it("keeps the change on screen and reports it", async () => {
    const { main, guard } = await load(fakeStorage({}, true));
    const failed = vi.fn();
    guard.subscribeSaveFailed(failed);
    main.setPersistedState(tick);
    expect(main.getSnapshot().checklist.completedStepIds).toEqual(["s1"]);
    expect(guard.saveFailed()).toBe(true);
    await Promise.resolve();
    expect(failed).toHaveBeenCalledTimes(1);
    main.setPersistedState(tick);
    await Promise.resolve();
    expect(failed).toHaveBeenCalledTimes(1); // one warning, not one per save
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
    main.setPersistedState(tick);
    expect(guard.saveFailed()).toBe(false);
  });
});

describe("unreadable saved data", () => {
  it.each(["{not json", "[1,2]", '"text"'])("is copied once before it is replaced: %s", async (raw) => {
    const storage = fakeStorage({ [KEY]: raw });
    const { main } = await load(storage);
    main.setPersistedState(tick);
    expect(storage.data.get(COPY)).toBe(raw);
    expect(storage.data.get(KEY)).not.toBe(raw);
    expect(storage.setItem.mock.calls.filter(([k]) => k === COPY)).toHaveLength(1);
  });

  it("never overwrites an existing copy", async () => {
    const storage = fakeStorage({ [KEY]: "{newer junk", [COPY]: "{first" });
    const { main } = await load(storage);
    main.setPersistedState(tick);
    expect(storage.data.get(COPY)).toBe("{first");
  });

  it("is left in place when it cannot be copied", async () => {
    const storage = fakeStorage({ [KEY]: "{not json" }, true);
    storage.setItem.mockImplementationOnce(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    storage.setItem.mockImplementation((k, v) => void storage.data.set(k, v));
    const { main, guard } = await load(storage);
    main.setPersistedState(tick);
    expect(storage.data.get(KEY)).toBe("{not json");
    expect(main.getSnapshot().checklist.completedStepIds).toEqual(["s1"]);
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
    main.setPersistedState(tick);
    expect(storage.data.has(COPY)).toBe(false);
  });
});
