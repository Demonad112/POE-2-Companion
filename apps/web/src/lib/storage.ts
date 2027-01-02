import { migrateSnapshots } from "@poe2/core";
import { keepUnreadable, reportSaveFailure } from "./saveGuard";
import type { Picks, HomeStart, PersistedState, PlayerStage, Prefs } from "./types";

const STORAGE_KEY = "poe2-endgame-companion:v1";
export const STORAGE_VERSION = 1;

const DEFAULT_STATE: PersistedState = {
  version: STORAGE_VERSION,
  checklist: { completedStepIds: [], completedActionItemKeys: [] },
  atlas: { allocatedClusterIds: [], allocatedForkIds: [] },
  dashboard: { lastQuizAnswers: {}, pinnedStrategyId: undefined },
  character: { snapshots: [] },
  updatedAt: new Date(0).toISOString(),
};

export function defaultState(): PersistedState {
  return DEFAULT_STATE;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

/**
 * Keep whatever a stored payload still holds, slice by slice, each checked
 * against the shape this version reads. A slice that does not fit falls back to
 * its default; the rest of the player's progress survives. Used for every
 * payload, current version included, so a hand-edited or half-written value
 * cannot hand the app a wrong shape.
 */
function salvage(parsed: Record<string, unknown>): PersistedState {
  const checklist = isRecord(parsed.checklist) ? parsed.checklist : {};
  const atlas = isRecord(parsed.atlas) ? parsed.atlas : {};
  const dashboard = isRecord(parsed.dashboard) ? parsed.dashboard : {};
  const quiz = isRecord(dashboard.lastQuizAnswers) ? dashboard.lastQuizAnswers : {};
  const character = isRecord(parsed.character) ? parsed.character : {};
  return {
    ...DEFAULT_STATE,
    checklist: {
      completedStepIds: strings(checklist.completedStepIds),
      completedActionItemKeys: strings(checklist.completedActionItemKeys),
      ...(typeof checklist.hideCompleted === "boolean" ? { hideCompleted: checklist.hideCompleted } : {}),
      ...(typeof checklist.highestTier === "number" ? { highestTier: checklist.highestTier } : {}),
    },
    atlas: {
      allocatedClusterIds: strings(atlas.allocatedClusterIds),
      allocatedForkIds: strings(atlas.allocatedForkIds),
    },
    dashboard: {
      lastQuizAnswers: Object.fromEntries(
        Object.entries(quiz).filter((e): e is [string, string] => typeof e[1] === "string"),
      ),
      ...(typeof dashboard.pinnedStrategyId === "string" ? { pinnedStrategyId: dashboard.pinnedStrategyId } : {}),
    },
    character: { snapshots: migrateSnapshots(character.snapshots).snapshots },
    ...(isRecord(parsed.farm) && isRecord(parsed.farm.loadouts) ? { farm: parsed.farm as unknown as NonNullable<PersistedState["farm"]> } : {}),
    ...(isRecord(parsed.gems) ? { gems: parsed.gems as NonNullable<PersistedState["gems"]> } : {}),
    ...(isRecord(parsed.campaign) ? { campaign: { doneStepIds: strings(parsed.campaign.doneStepIds), ...readPicks(parsed.campaign.picks) } } : {}),
    ...(isRecord(parsed.prefs) ? { prefs: readPrefs(parsed.prefs) } : {}),
    ...(typeof parsed.updatedAt === "string" ? { updatedAt: parsed.updatedAt } : {}),
  };
}

const missing = (v: unknown): boolean => v === undefined || v === null;
const allStrings = (v: unknown): boolean => Array.isArray(v) && v.every((x) => typeof x === "string");
const oneOf = (...types: string[]) => (v: unknown): boolean => types.includes(typeof v);

/**
 * Whether `salvage` would drop something the player had: a part that is there but the wrong shape. A part that is
 * missing, a field this version does not know and a choice it no longer offers are not damage. Keep it in step with
 * `salvage`.
 */
function hasDamage(parsed: Record<string, unknown>): boolean {
  const bad = (part: unknown, checks: Record<string, (v: unknown) => boolean>): boolean =>
    !missing(part) && (!isRecord(part) || Object.entries(checks).some(([k, ok]) => !missing(part[k]) && !ok(part[k])));
  const { character } = parsed;
  return (
    bad(parsed.checklist, {
      completedStepIds: allStrings,
      completedActionItemKeys: allStrings,
      hideCompleted: oneOf("boolean"),
      highestTier: oneOf("number"),
    }) ||
    bad(parsed.atlas, { allocatedClusterIds: allStrings, allocatedForkIds: allStrings }) ||
    bad(parsed.dashboard, {
      lastQuizAnswers: (v) => isRecord(v) && allStrings(Object.values(v)),
      pinnedStrategyId: oneOf("string"),
    }) ||
    bad(character, {}) ||
    (isRecord(character) && migrateSnapshots(character.snapshots).dropped > 0) ||
    bad(parsed.farm, {}) ||
    (isRecord(parsed.farm) && !isRecord(parsed.farm.loadouts)) ||
    bad(parsed.gems, {}) ||
    bad(parsed.campaign, {
      doneStepIds: allStrings,
      picks: (v) => isRecord(v) && Object.values(v).every((p) => Array.isArray(p) && p.every(isPick)),
    }) ||
    bad(parsed.prefs, {
      homeStart: oneOf("string"),
      playerStage: oneOf("string"),
      currentAct: oneOf("number"),
      chosenBuildId: oneOf("string"),
      proDetail: oneOf("boolean"),
    })
  );
}

const HOME_STARTS: readonly HomeStart[] = ["dashboard", "farming", "character"];
export const PLAYER_STAGES: readonly PlayerStage[] = ["new", "campaign", "maps", "farming"];

const isPick = (v: unknown): v is number | null => v === null || (Number.isInteger(v) && (v as number) >= 0);

/** Keep the well-formed bonus picks; the key is left out when none are, as in saves from before picks existed. */
function readPicks(raw: unknown): { picks?: Picks } {
  if (!isRecord(raw)) return {};
  const good = Object.entries(raw).filter((e): e is [string, (number | null)[]] => Array.isArray(e[1]) && e[1].every(isPick));
  return good.length ? { picks: Object.fromEntries(good) } : {};
}

/** Keep only the preference fields that have the right shape. */
function readPrefs(raw: Record<string, unknown>): Partial<Prefs> {
  return {
    ...(HOME_STARTS.includes(raw.homeStart as HomeStart) || raw.homeStart === null
      ? { homeStart: raw.homeStart as HomeStart | null }
      : {}),
    ...(PLAYER_STAGES.includes(raw.playerStage as PlayerStage) || raw.playerStage === null
      ? { playerStage: raw.playerStage as PlayerStage | null }
      : {}),
    ...(typeof raw.currentAct === "number" && Number.isInteger(raw.currentAct) && raw.currentAct >= 1 && raw.currentAct <= 6
      ? { currentAct: raw.currentAct }
      : raw.currentAct === null
        ? { currentAct: null }
        : {}),
    ...(typeof raw.chosenBuildId === "string" || raw.chosenBuildId === null
      ? { chosenBuildId: raw.chosenBuildId as string | null }
      : {}),
    ...(typeof raw.proDetail === "boolean" ? { proDetail: raw.proDetail } : {}),
  };
}

/** New visitors start in Simple mode (proDetail off); a stored choice always wins. */
const DEFAULT_PREFS: Prefs = { homeStart: null, playerStage: null, currentAct: null, chosenBuildId: null, proDetail: false };

/** Preferences with defaults filled in; tolerates payloads written before they existed. */
export function getPrefs(state: PersistedState): Prefs {
  return { ...DEFAULT_PREFS, ...(state.prefs ? readPrefs(state.prefs as Record<string, unknown>) : {}) };
}

/**
 * Parse a stored payload. Pure, so it can be tested without a window.
 *
 * Every payload is salvaged slice by slice rather than trusted or discarded, so
 * neither a version bump nor one malformed slice costs the player their
 * checklist, Atlas or history. Only unreadable or non-object payloads reset.
 * Character snapshots are versioned on their own and migrated here.
 */
export function parsePersisted(raw: string | null): PersistedState {
  if (!raw) return DEFAULT_STATE;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return DEFAULT_STATE;
    return salvage(parsed);
  } catch {
    return DEFAULT_STATE;
  }
}

/** Whether `parsePersisted` keeps all of a stored payload, so writing over it loses nothing. */
function intact(raw: string): boolean {
  try {
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) && !hasDamage(parsed);
  } catch {
    return false;
  }
}

type ProgressCommit =
  | { ok: true; before: PersistedState; state: PersistedState }
  | { ok: false; state: PersistedState };

export function createProgressStore(
  getWindow = (): Window | undefined => typeof window === "undefined" ? undefined : window,
) {
  let cache = DEFAULT_STATE;
  let cachedRaw: string | null | undefined;
  let invalidated = true;
  const listeners = new Set<() => void>();

  function read(raw: string | null): PersistedState {
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cache = parsePersisted(raw);
    }
    invalidated = false;
    return cache;
  }

  function getSnapshot(): PersistedState {
    const browser = getWindow();
    if (browser && invalidated) {
      try {
        read(browser.localStorage.getItem(STORAGE_KEY));
      } catch {
        // A blocked read leaves the last known saved state visible.
      }
    }
    return cache;
  }

  function invalidate(event: StorageEvent): void {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    invalidated = true;
    listeners.forEach((listener) => listener());
  }

  function subscribe(callback: () => void): () => void {
    const browser = getWindow();
    if (!listeners.size) {
      invalidated = true;
      browser?.addEventListener?.("storage", invalidate);
    }
    listeners.add(callback);
    return () => {
      listeners.delete(callback);
      if (!listeners.size) browser?.removeEventListener?.("storage", invalidate);
    };
  }

  function refuse(): ProgressCommit {
    reportSaveFailure();
    return { ok: false, state: cache };
  }

  async function setPersistedState(
    updater: (prev: PersistedState) => PersistedState,
  ): Promise<ProgressCommit> {
    const browser = getWindow();
    if (!browser) return { ok: false, state: cache };

    const commit = (): ProgressCommit => {
      const shown = cache;
      try {
        let storage: Storage;
        let raw: string | null;
        try {
          storage = browser.localStorage;
          raw = storage.getItem(STORAGE_KEY);
        } catch {
          return refuse();
        }

        const before = read(raw);
        const next = updater(before);
        if (next === before) return { ok: true, before, state: before };

        if (raw !== null && !intact(raw) && !keepUnreadable(STORAGE_KEY, raw, storage)) return refuse();
        const state = { ...next, updatedAt: new Date().toISOString() };
        try {
          const saved = JSON.stringify(state);
          storage.setItem(STORAGE_KEY, saved);
          cachedRaw = saved;
          cache = state;
          return { ok: true, before, state };
        } catch {
          return refuse();
        }
      } finally {
        if (cache !== shown) listeners.forEach((listener) => listener());
      }
    };

    const locks = browser.navigator?.locks;
    // A fresh read handles sequential writes without Web Locks. Simultaneous writes in different tabs can still race.
    if (!locks) return commit();
    let acquired = false;
    try {
      return await locks.request(STORAGE_KEY, () => {
        acquired = true;
        return commit();
      });
    } catch (error) {
      if (acquired) throw error;
      return refuse();
    }
  }

  return { getSnapshot, setPersistedState, subscribe };
}

export function getServerSnapshot(): PersistedState {
  return DEFAULT_STATE;
}

export const { getSnapshot, setPersistedState, subscribe } = createProgressStore();
