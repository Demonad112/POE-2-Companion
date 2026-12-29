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

// Module-level cache + subscriber list backing useSyncExternalStore, so the
// localStorage read only ever happens once per client session (lazily, on
// first getSnapshot() call) instead of inside a render/effect body.
let cache: PersistedState = DEFAULT_STATE;
let cacheInitialized = false;
const listeners = new Set<() => void>();
// Set when unreadable or damaged data could not be copied aside, so nothing may replace it.
let locked = false;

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

function readFromLocalStorage(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw && !intact(raw)) locked = !keepUnreadable(STORAGE_KEY, raw);
    return parsePersisted(raw);
  } catch {
    return DEFAULT_STATE;
  }
}

function writeToLocalStorage(state: PersistedState): void {
  if (locked) return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...state, updatedAt: new Date().toISOString() })
    );
  } catch {
    // Full or blocked storage: the change stays on screen, and the page says it was not saved.
    reportSaveFailure();
  }
}

export function getSnapshot(): PersistedState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  if (!cacheInitialized) {
    cache = readFromLocalStorage();
    cacheInitialized = true;
  }
  return cache;
}

export function getServerSnapshot(): PersistedState {
  return DEFAULT_STATE;
}

export function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function setPersistedState(
  updater: (prev: PersistedState) => PersistedState
): void {
  const prev = getSnapshot();
  const next = updater(prev);
  // An updater that returns exactly what it was given has decided nothing
  // changed, and serialising the whole state to localStorage and waking every
  // subscriber for that is pure cost. One character import runs the analysis
  // several times as the affix data, tree and ladder arrive, and each pass
  // re-recorded a history that had not moved.
  if (next === prev) return;
  cache = next;
  cacheInitialized = true;
  writeToLocalStorage(next);
  listeners.forEach((listener) => listener());
}
