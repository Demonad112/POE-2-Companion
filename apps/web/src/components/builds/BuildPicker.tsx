"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { Detail, ProOnly } from "@/components/shared/Detail";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FARM_PUBLIC } from "@/lib/farmAvailability";
import { usePrefs } from "@/hooks/usePrefs";
import { BASE_PATH } from "@/lib/basePath";
import {
  NO_FILTERS,
  activeFilterCount,
  BUILDS,
  BUILD_STAGES,
  canAnalyzeBuild,
  filterBuilds,
  filtersFromQuery,
  type BuildFilters,
  type BuildRecord,
} from "@/data/starterBuilds";

const CLASSES = ["Warrior", "Mercenary", "Ranger", "Huntress", "Witch", "Sorceress", "Monk", "Druid", "Duelist", "Shadow"];

const SELECTS: { key: "stage" | "playStyle" | "difficulty" | "budget" | "className"; label: string; options: [string, string][] }[] = [
  { key: "stage", label: "Stage", options: Object.entries(BUILD_STAGES) },
  { key: "playStyle", label: "Play style", options: [["minions", "Minions"], ["totems", "Totems"], ["ranged", "Ranged"], ["melee", "Melee"], ["caster", "Caster"], ["traps", "Traps"]] },
  { key: "difficulty", label: "Difficulty", options: [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]] },
  { key: "budget", label: "Budget", options: [["start", "League start"], ["mid", "Mid"], ["high", "High"]] },
  { key: "className", label: "Class", options: CLASSES.map((c) => [c, c]) },
];

const BUDGET = { start: "Starter gear", mid: "Mid", high: "High" } as const;

/**
 * Puts a verified catalog snapshot in the Character page's reference slot (session storage only, never the personal
 * character) and opens it. The code is fetched from the shipped copy and never goes into the URL.
 */
function AnalyzeButton({ build }: { build: BuildRecord }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!canAnalyzeBuild(build)) return null;
  const open = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${BASE_PATH}${build.pob.codePath}`);
      if (!res.ok) throw new Error(String(res.status));
      // Loaded on tap: the slot module pulls in the core PoB helpers, which the Builds page otherwise never needs.
      const { REFERENCE_ERROR_TEXT, writeReference } = await import("@/lib/referenceBuild");
      const result = writeReference({
        schemaVersion: 1,
        id: `catalog-${build.id}`,
        title: `${build.name} (${[build.className, build.ascendancy].filter(Boolean).join(" · ")})`,
        creator: null,
        guideUrl: build.pob.sourceUrl,
        source: "catalog",
        patch: build.patch,
        pobCode: await res.text(),
        createdAt: new Date().toISOString(),
      });
      if (!result.ok) {
        setError(REFERENCE_ERROR_TEXT[result.error]);
        setBusy(false);
        return;
      }
      router.push("/character/#slot=reference");
    } catch {
      setError("Could not load this build's PoB code. Check your connection and try again.");
      setBusy(false);
    }
  };
  return (
    <>
      <button type="button" className="btn btn-primary" onClick={() => void open()} disabled={busy} data-testid="analyze-build">
        {busy ? "Opening…" : "Analyze in Character"}
      </button>
      {error ? <p className="text-sm text-danger" role="alert">{error}</p> : null}
    </>
  );
}

function Card({ build, chosen, onUse }: { build: BuildRecord; chosen: boolean; onUse: () => void }) {
  const identity = [build.className, build.ascendancy].filter(Boolean).join(" · ");
  const levelLabel = build.kind === "snapshot" ? `Level ${build.level}` : null;
  return (
    <li className="card flex flex-col gap-3 p-4" data-testid="build-card" data-stage={build.stage}>
      <div>
        <p className="text-sm text-accent">{BUILD_STAGES[build.stage]} · PoE2 {build.patch}</p>
        <h2 className="text-lg font-semibold text-ink">{build.name}</h2>
        <p className="text-sm text-ink-dim">{[identity, levelLabel].filter(Boolean).join(" · ")}</p>
        {build.kind === "guide" ? (
          <p className="text-sm text-ink-dim">
            {build.creator} · <time dateTime={build.updatedOn}>{build.updatedOn}</time>
            {build.inProgress ? " · Guide in progress" : null}
          </p>
        ) : (
          <p className="text-sm text-ink-dim">Companion PoB snapshot</p>
        )}
      </div>
      {build.difficulty || build.budget ? (
        <p className="flex flex-wrap gap-x-3 text-sm text-ink-dim">
          {build.difficulty ? <span><span className="capitalize">{build.difficulty}</span> play style</span> : null}
          {build.budget ? <span>{BUDGET[build.budget]} budget</span> : null}
        </p>
      ) : null}
      <p className="text-sm text-ink"><Detail text={build.notes} /></p>
      <div className="mt-auto grid grid-cols-2 gap-2">
        {build.kind === "snapshot" && canAnalyzeBuild(build) ? (
          <div className="col-span-2 grid gap-1">
            <AnalyzeButton build={build} />
          </div>
        ) : null}
        <a className="btn btn-secondary" href={build.href} rel="noopener noreferrer" target="_blank">
          {build.kind === "guide" ? "Open guide" : "View PoB snapshot"}
        </a>
        <button type="button" className="btn btn-quiet" onClick={onUse} aria-pressed={chosen}>
          {chosen ? "Your build" : "Use this build"}
        </button>
        {build.kind === "snapshot" && !canAnalyzeBuild(build) ? (
          <p className="col-span-2 text-sm text-ink-dim">
            To inspect it beside your own character, copy its PoB code and paste it under{" "}
            <Link href="/character/#slot=reference" className="text-accent underline underline-offset-2">Reference Build</Link>.
          </p>
        ) : null}
      </div>
    </li>
  );
}

export function BuildPicker() {
  const { chosenBuildId, setChosenBuildId } = usePrefs();
  // The static HTML is the unfiltered list (no Suspense bailout, so the cards are in out/builds/index.html). The
  // query (/start links here with ?leaguestart=1) is applied after hydration, so the first client
  // render matches the HTML.
  const [filters, setFilters] = useState<BuildFilters>(NO_FILTERS);
  useEffect(() => {
    const query = window.location.search;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the URL after hydration
    if (query) setFilters(filtersFromQuery(query));
  }, []);
  const [open, setOpen] = useState(false);

  return <BuildPickerView {...{ filters, setFilters, open, setOpen, chosenBuildId, setChosenBuildId }} />;
}

/** The page under the state above. `open` is the phone filter panel; from 981px the filters always show. */
export function BuildPickerView({
  filters,
  setFilters,
  open,
  setOpen,
  chosenBuildId,
  setChosenBuildId,
}: {
  filters: BuildFilters;
  setFilters: Dispatch<SetStateAction<BuildFilters>>;
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  chosenBuildId: string | null;
  setChosenBuildId: (id: string | null) => void;
}) {
  const active = activeFilterCount(filters);
  const shown = filterBuilds(BUILDS, filters);
  const chosen = BUILDS.find((b) => b.id === chosenBuildId);
  const set = (patch: Partial<BuildFilters>) => setFilters((f) => ({ ...f, ...patch }));

  return (
    <div className="flex flex-col gap-5">
      <div role="note" className="card px-4 py-3 text-sm text-ink" data-testid="build-guide-note">
        <p>
          <Detail text={{
            basic: "Start with a campaign guide. Use a snapshot to compare a character at a specific level.",
            pro: "Starter guides cover campaign progression. Snapshots show one saved character. Any difficulty or budget label is a Companion estimate for that entry.",
          }} />
        </p>
        {/* Said here once, not on every card. */}
        <p className="mt-1 text-ink-dim">
          Web guides: if the creator shares a PoB2 export, copy it to import it. Analyze in Character opens a snapshot as a
          Reference Build and leaves your saved character alone.
        </p>
        <ProOnly>
          <p className="mt-1 text-ink-dim" data-testid="build-evidence-note">
            Read the creator’s guide for requirements and use the dated PoB snapshot for its recorded loadout.
          </p>
        </ProOnly>
      </div>

      {chosen ? (
        <p className="card flex flex-wrap items-center gap-x-3 px-4 py-3 text-sm" data-testid="chosen-build">
          <span className="text-ink-dim">Your build:</span>
          <strong className="text-ink">{chosen.name} ({chosen.className})</strong>
          <button type="button" className="text-accent underline underline-offset-2" onClick={() => setChosenBuildId(null)}>clear</button>
        </p>
      ) : null}

      <button
        type="button"
        className="btn btn-secondary self-start min-[981px]:hidden"
        aria-expanded={open}
        aria-controls="build-filters"
        onClick={() => setOpen((o) => !o)}
      >
        {active ? `Filters (${active} active)` : "Filters"}
      </button>

      <form id="build-filters" className={`${open ? "grid" : "hidden min-[981px]:grid"} grid-cols-2 gap-3 lg:grid-cols-6`} aria-label="Build filters" onSubmit={(e) => e.preventDefault()}>
        {SELECTS.map((s) => (
          <label key={s.key} className="flex flex-col gap-1 text-sm text-ink-dim">
            {s.label}
            <select
              className="card min-h-11 min-w-0 px-2 py-2 text-ink"
              value={filters[s.key]}
              onChange={(e) => {
                const value = e.target.value;
                if (s.key === "stage" && value && value !== "starter") {
                  set({ stage: value as BuildFilters["stage"], leagueStart: false });
                } else {
                  set({ [s.key]: value } as Partial<BuildFilters>);
                }
              }}
            >
              <option value="">Any</option>
              {s.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        ))}
        <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={filters.leagueStart} onChange={(e) => {
            const leagueStart = e.target.checked;
            set(leagueStart ? { leagueStart, stage: "starter" } : { leagueStart });
          }} />
          Good for league start
        </label>
      </form>

      <p className="text-sm text-ink-dim" aria-live="polite" data-testid="result-count">
        {shown.length} {shown.length === 1 ? "build" : "builds"}
      </p>

      {shown.length === 0 ? (
        <div className="card p-6" data-testid="empty-hint">
          <p className="text-ink">{filters.stage === "bis" ? "No best-in-slot entries are verified for this patch." : "No builds match all of these. Loosen a filter."}</p>
          <button type="button" className="btn btn-secondary mt-3" onClick={() => setFilters(NO_FILTERS)}>Clear filters</button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 min-[700px]:grid-cols-2 xl:grid-cols-3">
          {shown.map((b) => (
            <Card key={b.id} build={b} chosen={b.id === chosenBuildId} onUse={() => setChosenBuildId(b.id)} />
          ))}
        </ul>
      )}

      {FARM_PUBLIC && (
        <p className="text-sm text-ink-dim">
          Looking for the ladder meta instead? It is under <Link href="/dashboard" className="text-accent underline">Farm</Link>.
        </p>
      )}
    </div>
  );
}
