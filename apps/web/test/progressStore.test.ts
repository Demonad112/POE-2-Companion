import { describe, expect, it } from "vitest";
import { setStepDone } from "@/lib/campaignSlice";
import { createProgressStore } from "@/lib/storage";

const KEY = "poe2-endgame-companion:v1";

function tabs(withLocks: boolean) {
  const values = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
  let queue = Promise.resolve();
  const acquired: string[] = [];
  const locks = {
    request<T>(name: string, callback: () => T) {
      const next = queue.then(() => {
        acquired.push(name);
        return callback();
      });
      queue = next.then(() => undefined, () => undefined);
      return next;
    },
  };
  const tab = () => {
    const events = new EventTarget();
    const browser = {
      localStorage,
      navigator: { locks: withLocks ? locks : undefined },
      addEventListener: events.addEventListener.bind(events),
      removeEventListener: events.removeEventListener.bind(events),
    } as unknown as Window;
    return {
      ...createProgressStore(() => browser),
      storageEvent: (key: string | null, newValue: string | null) =>
        events.dispatchEvent(Object.assign(new Event("storage"), { key, newValue })),
    };
  };
  return { tab, acquired };
}

describe("progress transactions across tabs", () => {
  it.each([true, false])("keeps concurrent Campaign and Atlas ticks (Web Locks: %s)", async (withLocks) => {
    const { tab, acquired } = tabs(withLocks);
    const campaign = tab();
    const atlas = tab();
    const snapshots: unknown[] = [];
    const unsubscribe = campaign.subscribe(() => snapshots.push(campaign.getSnapshot()));
    const stale = JSON.stringify(atlas.getSnapshot());
    campaign.getSnapshot();

    await Promise.all([
      campaign.setPersistedState((prev) => setStepDone(prev, "reward", true)),
      atlas.setPersistedState((prev) => ({ ...prev, atlas: { ...prev.atlas, allocatedClusterIds: ["cluster"] } })),
    ]);
    expect(acquired).toEqual(withLocks ? [KEY, KEY] : []);
    const saved = tab().getSnapshot();
    expect(saved.campaign?.doneStepIds).toEqual(["reward"]);
    expect(saved.atlas.allocatedClusterIds).toEqual(["cluster"]);

    // Events are queued by the browser. A notification about an older write must read the current blob.
    expect(campaign.getSnapshot().atlas.allocatedClusterIds).toEqual([]);
    campaign.storageEvent(KEY, stale);
    expect(campaign.getSnapshot()).toEqual(saved);
    expect(snapshots.at(-1)).toEqual(saved);
    unsubscribe();
  });

  it("commits the intent from two stale unchecked rows and allows a deliberate uncheck", async () => {
    const { tab } = tabs(true);
    const first = tab();
    const second = tab();
    const desired = !(second.getSnapshot().campaign?.doneStepIds.includes("reward") ?? false);
    await first.setPersistedState((prev) => setStepDone(prev, "reward", true));
    await second.setPersistedState((prev) => setStepDone(prev, "reward", desired));
    expect(tab().getSnapshot().campaign?.doneStepIds).toEqual(["reward"]);
    await second.setPersistedState((prev) => setStepDone(prev, "reward", false));
    expect(tab().getSnapshot().campaign?.doneStepIds).toEqual([]);
  });
});
