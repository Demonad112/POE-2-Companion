/**
 * Progress export / import (RV1-6). File rules and previews have no browser dependencies.
 *
 * What travels: checklist, Atlas, dashboard, Farm Planner, gem-tier and campaign progress.
 * What does not: character history (its keys are `account/name` handles), display
 * prefs, caches, banner dismissals and every UI/fx setting. The file holds no
 * account, name, key or contact detail.
 */
import type { setPersistedState } from "./storage";
import type { Picks, FarmPersisted, PersistedState } from "./types";

export const EXPORT_APP = "poe2-endgame-companion";
export const EXPORT_VERSION = 1;
/** A real export is a few KB; 1 MB is generous and bounds what the parser touches. */
export const MAX_IMPORT_BYTES = 1_000_000;
const MAX_ITEMS = 5_000;
const MAX_STRING = 200;

export type ProgressData = Pick<PersistedState, "checklist" | "atlas" | "dashboard" | "farm" | "gems" | "campaign">;

export interface ProgressExport {
  app: typeof EXPORT_APP;
  version: typeof EXPORT_VERSION;
  exportedAt: string;
  data: ProgressData;
}

export type ImportMode = "merge" | "replace";
export type ParseResult = { ok: true; data: ProgressData } | { ok: false; error: string };

export function buildExport(state: PersistedState, now: Date = new Date()): ProgressExport {
  const { checklist, atlas, dashboard, farm, gems, campaign } = state;
  return {
    app: EXPORT_APP,
    version: EXPORT_VERSION,
    exportedAt: now.toISOString(),
    data: { checklist, atlas, dashboard, ...(farm ? { farm } : {}), ...(gems ? { gems } : {}), ...(campaign ? { campaign } : {}) },
  };
}

export function exportFileName(now: Date = new Date()): string {
  return `poe2-companion-progress-${now.toISOString().slice(0, 10)}.json`;
}

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === "string" && v.length <= MAX_STRING;
const isStrArray = (v: unknown): v is string[] => Array.isArray(v) && v.length <= MAX_ITEMS && v.every(isStr);
const isStrMap = (v: unknown): v is Record<string, string> =>
  isRecord(v) && Object.keys(v).length <= MAX_ITEMS && Object.entries(v).every(([k, x]) => isStr(k) && isStr(x));
const isPicks = (v: unknown): v is Picks =>
  isRecord(v) &&
  Object.keys(v).length <= MAX_ITEMS &&
  Object.entries(v).every(
    ([k, x]) =>
      isStr(k) && Array.isArray(x) && x.length <= 10 && x.every((n) => n === null || (Number.isInteger(n) && n >= 0 && n <= 100)),
  );
const onlyKeys = (o: Record<string, unknown>, allowed: readonly string[]) => Object.keys(o).every((k) => allowed.includes(k));

class Invalid extends Error {}
const fail = (msg: string): never => {
  throw new Invalid(msg);
};

function checklist(v: unknown): PersistedState["checklist"] {
  if (!isRecord(v) || !onlyKeys(v, ["completedStepIds", "completedActionItemKeys", "hideCompleted", "highestTier"]))
    return fail("Checklist section is not recognised.");
  if (!isStrArray(v.completedStepIds) || !isStrArray(v.completedActionItemKeys)) return fail("Checklist lists are invalid.");
  if (v.hideCompleted !== undefined && typeof v.hideCompleted !== "boolean") return fail("Checklist setting is invalid.");
  if (v.highestTier !== undefined && !(Number.isInteger(v.highestTier) && (v.highestTier as number) >= 0 && (v.highestTier as number) <= 100))
    return fail("Waystone tier is invalid.");
  return {
    completedStepIds: v.completedStepIds,
    completedActionItemKeys: v.completedActionItemKeys,
    ...(v.hideCompleted !== undefined ? { hideCompleted: v.hideCompleted as boolean } : {}),
    ...(v.highestTier !== undefined ? { highestTier: v.highestTier as number } : {}),
  };
}

function atlas(v: unknown): PersistedState["atlas"] {
  if (!isRecord(v) || !onlyKeys(v, ["allocatedClusterIds", "allocatedForkIds"])) return fail("Atlas section is not recognised.");
  if (!isStrArray(v.allocatedClusterIds) || !isStrArray(v.allocatedForkIds)) return fail("Atlas lists are invalid.");
  return { allocatedClusterIds: v.allocatedClusterIds, allocatedForkIds: v.allocatedForkIds };
}

function dashboard(v: unknown): PersistedState["dashboard"] {
  if (!isRecord(v) || !onlyKeys(v, ["lastQuizAnswers", "pinnedStrategyId"])) return fail("Dashboard section is not recognised.");
  if (!isStrMap(v.lastQuizAnswers)) return fail("Quiz answers are invalid.");
  if (v.pinnedStrategyId !== undefined && !isStr(v.pinnedStrategyId)) return fail("Pinned strategy is invalid.");
  return {
    lastQuizAnswers: v.lastQuizAnswers,
    ...(v.pinnedStrategyId !== undefined ? { pinnedStrategyId: v.pinnedStrategyId as string } : {}),
  };
}

function gems(v: unknown): NonNullable<PersistedState["gems"]> {
  if (!isRecord(v) || !onlyKeys(v, ["maxSupportTier"])) return fail("Gems section is not recognised.");
  const t = v.maxSupportTier;
  if (t !== undefined && t !== null && !(Number.isInteger(t) && (t as number) >= 0 && (t as number) <= 100))
    return fail("Support gem tier is invalid.");
  return t === undefined ? {} : { maxSupportTier: t as number | null };
}

function campaign(v: unknown): NonNullable<PersistedState["campaign"]> {
  if (!isRecord(v) || !onlyKeys(v, ["doneStepIds", "picks"])) return fail("Campaign section is not recognised.");
  if (!isStrArray(v.doneStepIds)) return fail("Campaign list is invalid.");
  if (v.picks !== undefined && !isPicks(v.picks)) return fail("Campaign bonus picks are invalid.");
  return { doneStepIds: v.doneStepIds, ...(v.picks !== undefined ? { picks: v.picks as Picks } : {}) };
}

function farm(v: unknown): FarmPersisted {
  if (!isRecord(v) || !onlyKeys(v, ["loadouts", "current", "risk", "buildAware", "presets", "view"]))
    return fail("Farm section is not recognised.");
  const { loadouts } = v;
  if (!isRecord(loadouts) || Object.keys(loadouts).length > MAX_ITEMS) return fail("Farm loadouts are invalid.");
  for (const [k, e] of Object.entries(loadouts)) {
    if (!isStr(k) || !isRecord(e) || !isRecord(e.loadout) || !(e.baseline === null || isRecord(e.baseline)))
      return fail("A farm loadout is invalid.");
  }
  if (v.current !== undefined && !isStr(v.current)) return fail("Farm selection is invalid.");
  if (v.risk !== undefined && !isStr(v.risk)) return fail("Farm risk is invalid.");
  if (v.buildAware !== undefined && typeof v.buildAware !== "boolean") return fail("Farm setting is invalid.");
  if (v.presets !== undefined && !isStrMap(v.presets)) return fail("Farm presets are invalid.");
  if (v.view !== undefined && v.view !== "quick" && v.view !== "full") return fail("Farm view is invalid.");
  return v as unknown as FarmPersisted;
}

/**
 * Validate an export file's text. Strict: wrong app or version, a section or field
 * this app does not own, a wrong type or an oversize file is rejected whole, so
 * nothing is ever half-applied.
 */
export function parseImport(text: string): ParseResult {
  if (text.length > MAX_IMPORT_BYTES) return { ok: false, error: "File is too large to be a progress export." };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "File is not valid JSON." };
  }
  try {
    if (!isRecord(raw) || !onlyKeys(raw, ["app", "version", "exportedAt", "data"]) || raw.app !== EXPORT_APP)
      return fail("This is not a progress file from this site.");
    if (raw.version !== EXPORT_VERSION) return fail(`Unsupported file version (${String(raw.version)}); this site reads version ${EXPORT_VERSION}.`);
    const d = raw.data;
    if (!isRecord(d) || !onlyKeys(d, ["checklist", "atlas", "dashboard", "farm", "gems", "campaign"])) return fail("File has sections this site does not know.");
    if (!d.checklist || !d.atlas || !d.dashboard) return fail("File is missing checklist, Atlas or dashboard progress.");
    return {
      ok: true,
      data: {
        checklist: checklist(d.checklist),
        atlas: atlas(d.atlas),
        dashboard: dashboard(d.dashboard),
        ...(d.farm !== undefined ? { farm: farm(d.farm) } : {}),
        ...(d.gems !== undefined ? { gems: gems(d.gems) } : {}),
        ...(d.campaign !== undefined ? { campaign: campaign(d.campaign) } : {}),
      },
    };
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, error: e.message };
    throw e;
  }
}

const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];

/** The file's picks win, one group at a time: a group the file leaves open keeps the player's own pick. */
function mergePicks(own: Picks = {}, file: Picks = {}): { picks?: Picks } {
  const ids = union(Object.keys(own), Object.keys(file));
  if (ids.length === 0) return {};
  const of = (p: Picks, id: string) => (Object.hasOwn(p, id) ? p[id]! : []);
  return {
    picks: Object.fromEntries(
      ids.map((id) => {
        const [a, b] = [of(own, id), of(file, id)];
        return [id, Array.from({ length: Math.max(a.length, b.length) }, (_, i) => b[i] ?? a[i] ?? null)];
      }),
    ),
  };
}

/**
 * Apply validated data. `replace` makes the saved progress equal the file (farm and
 * gems the file lacks are cleared); `merge` keeps everything already ticked and adds
 * the file's, with the file winning single-value settings. Character history and
 * display prefs are never touched.
 */
export function applyImport(prev: PersistedState, data: ProgressData, mode: ImportMode): PersistedState {
  if (mode === "replace") {
    const { farm: _f, gems: _g, campaign: _c, ...rest } = prev;
    void _f;
    void _g;
    void _c;
    return {
      ...rest,
      checklist: data.checklist,
      atlas: data.atlas,
      dashboard: data.dashboard,
      ...(data.farm ? { farm: data.farm } : {}),
      ...(data.gems ? { gems: data.gems } : {}),
      ...(data.campaign ? { campaign: data.campaign } : {}),
    };
  }
  const c = data.checklist;
  const highestTier = Math.max(prev.checklist.highestTier ?? 0, c.highestTier ?? 0);
  return {
    ...prev,
    checklist: {
      ...prev.checklist,
      completedStepIds: union(prev.checklist.completedStepIds, c.completedStepIds),
      completedActionItemKeys: union(prev.checklist.completedActionItemKeys, c.completedActionItemKeys),
      ...(c.hideCompleted !== undefined ? { hideCompleted: c.hideCompleted } : {}),
      ...(highestTier > 0 ? { highestTier } : {}),
    },
    atlas: {
      allocatedClusterIds: union(prev.atlas.allocatedClusterIds, data.atlas.allocatedClusterIds),
      allocatedForkIds: union(prev.atlas.allocatedForkIds, data.atlas.allocatedForkIds),
    },
    dashboard: {
      lastQuizAnswers: { ...prev.dashboard.lastQuizAnswers, ...data.dashboard.lastQuizAnswers },
      ...((data.dashboard.pinnedStrategyId ?? prev.dashboard.pinnedStrategyId) !== undefined
        ? { pinnedStrategyId: (data.dashboard.pinnedStrategyId ?? prev.dashboard.pinnedStrategyId) as string }
        : {}),
    },
    ...(data.farm || prev.farm
      ? { farm: { ...prev.farm, ...data.farm, loadouts: { ...prev.farm?.loadouts, ...data.farm?.loadouts } } as FarmPersisted }
      : {}),
    ...(data.gems || prev.gems ? { gems: { ...prev.gems, ...data.gems } } : {}),
    ...(data.campaign || prev.campaign
      ? {
          campaign: {
            doneStepIds: union(prev.campaign?.doneStepIds ?? [], data.campaign?.doneStepIds ?? []),
            ...mergePicks(prev.campaign?.picks, data.campaign?.picks),
          },
        }
      : {}),
  };
}

type PreviewGroup = {
  group: string;
  items: { label: string; values: unknown[]; ids?: string[] }[];
};

export type ImportPreview = { merge: PreviewGroup[]; replace: PreviewGroup[] };

function previewChanges(from: PersistedState, to: PersistedState): PreviewGroup[] {
  const groups: PreviewGroup[] = [];
  const section = (group: string) => {
    const items: PreviewGroup["items"] = [];
    groups.push({ group, items });
    return {
      list(label: string, plural: string, before: string[] = [], after: string[] = []) {
        const kept = new Set(after);
        const changed = [...new Set(before)].filter((id) => !kept.has(id)).sort();
        if (changed.length) items.push({ label: `${changed.length} ${changed.length === 1 ? label : plural}`, values: changed, ids: changed });
      },
      entries(label: string, plural: string, before: unknown, incoming: unknown, listIds = false) {
        if (!isRecord(before)) return;
        const after = isRecord(incoming) ? incoming : {};
        const changed = Object.keys(before).sort()
          .filter((key) => !Object.hasOwn(after, key) || JSON.stringify(before[key]) !== JSON.stringify(after[key]))
          .map((key) => [key, before[key]] as const);
        if (changed.length) {
          items.push({
            label: `${changed.length} ${changed.length === 1 ? label : plural}`,
            values: changed,
            ...(listIds ? { ids: changed.map(([id]) => id) } : {}),
          });
        }
      },
      setting(label: string, before: unknown, after: unknown) {
        if (before !== undefined && JSON.stringify(before) !== JSON.stringify(after)) items.push({ label, values: [before] });
      },
    };
  };
  const picks = (state: PersistedState) =>
    Object.fromEntries(Object.entries(state.campaign?.picks ?? {}).flatMap(([id, choices]) =>
      choices.flatMap((option, index) => option === null ? [] : [[`${id}::${index}`, option]]),
    ));

  const campaign = section("Campaign");
  campaign.list("campaign tick", "campaign ticks", from.campaign?.doneStepIds, to.campaign?.doneStepIds);
  campaign.entries("bonus choice", "bonus choices", picks(from), picks(to), true);

  const checklist = section("Checklist");
  checklist.list("completed step", "completed steps", from.checklist.completedStepIds, to.checklist.completedStepIds);
  checklist.list("completed sub-step", "completed sub-steps", from.checklist.completedActionItemKeys, to.checklist.completedActionItemKeys);
  checklist.setting("Highest Waystone tier", from.checklist.highestTier, to.checklist.highestTier);
  checklist.setting("Hide completed setting", from.checklist.hideCompleted, to.checklist.hideCompleted);

  const atlas = section("Atlas");
  atlas.list("cluster", "clusters", from.atlas.allocatedClusterIds, to.atlas.allocatedClusterIds);
  atlas.list("Memory Fork", "Memory Forks", from.atlas.allocatedForkIds, to.atlas.allocatedForkIds);

  const other = section("Other progress");
  other.entries("quiz answer", "quiz answers", from.dashboard.lastQuizAnswers, to.dashboard.lastQuizAnswers);
  other.setting("Pinned strategy", from.dashboard.pinnedStrategyId, to.dashboard.pinnedStrategyId);
  other.setting("Support gem tier", from.gems?.maxSupportTier, to.gems?.maxSupportTier);
  other.entries("Farm loadout", "Farm loadouts", from.farm?.loadouts, to.farm?.loadouts);
  other.entries("Farm preset", "Farm presets", from.farm?.presets, to.farm?.presets);
  const farmSettings = (farm: FarmPersisted | undefined) => {
    const values = [farm?.current, farm?.risk, farm?.buildAware, farm?.view];
    return values.some((value) => value !== undefined) ? values : undefined;
  };
  other.setting("Farm planner settings", farmSettings(from.farm), farmSettings(to.farm));
  return groups.filter(({ items }) => items.length > 0);
}

export function previewImport(current: PersistedState, data: ProgressData): ImportPreview {
  return {
    merge: previewChanges(applyImport(current, data, "merge"), current),
    replace: previewChanges(current, applyImport(current, data, "replace")),
  };
}

type RestoreResult = { status: "saved" | "failed" | "cancelled" } | { status: "review"; preview: ImportPreview };

export async function restoreProgress(
  commit: typeof setPersistedState,
  data: ProgressData,
  mode: ImportMode,
  reviewed: ImportPreview,
  signal?: AbortSignal,
): Promise<RestoreResult> {
  let outcome: RestoreResult = { status: "saved" };
  const result = await commit((current) => {
    if (signal?.aborted) {
      outcome = { status: "cancelled" };
      return current;
    }
    const next = applyImport(current, data, mode);
    if (mode === "replace") {
      const replace = previewChanges(current, next);
      if (JSON.stringify(replace) !== JSON.stringify(reviewed.replace)) {
        outcome = { status: "review", preview: { ...previewImport(current, data), replace } };
        return current;
      }
    }
    return next;
  });
  return result.ok ? outcome : { status: "failed" };
}
