"use client";

import { useEffect, useState } from "react";
import { Detail, ProOnly } from "@/components/shared/Detail";
import Link from "next/link";
import { FARM_PUBLIC } from "@/lib/farmAvailability";
import { usePrefs } from "@/hooks/usePrefs";
import {
  NO_FILTERS,
  RANKED_ON,
  RANK_SOURCES,
  STARTER_BUILDS,
  filterBuilds,
  filtersFromQuery,
  type BuildFilters,
  type StarterBuild,
} from "@/data/starterBuilds";

const CLASSES = ["Warrior", "Mercenary", "Ranger", "Huntress", "Witch", "Sorceress", "Monk", "Druid", "Duelist", "Shadow"];

const SELECTS: { key: "playStyle" | "difficulty" | "budget" | "className"; label: string; options: [string, string][] }[] = [
  { key: "playStyle", label: "Play style", options: [["minions", "Minions"], ["totems", "Totems"], ["ranged", "Ranged"], ["melee", "Melee"], ["caster", "Caster"], ["traps", "Traps"]] },
  { key: "difficulty", label: "Difficulty", options: [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]] },
  { key: "budget", label: "Budget", options: [["start", "League start"], ["mid", "Mid"], ["high", "High"]] },
  { key: "className", label: "Class", options: CLASSES.map((c) => [c, c]) },
];

const DOTS = { easy: 1, medium: 2, hard: 3 } as const;
const BUDGET = { start: "League start", mid: "Mid", high: "High" } as const;

/** "2026-12-18" → "Dec 18, 2026" without time-zone drift. */
function shortDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function Card({ b, chosen, onUse, pro }: { b: StarterBuild; chosen: boolean; onUse: () => void; pro: boolean }) {
  return (
    <li className="card flex flex-col gap-3 p-4" data-testid="build-card">
      <div>
        <p className="text-xs font-medium text-ink-dim" data-testid="build-rank">
          #{b.rank} · <span title="League-start tier of the ascendancy">Tier {b.tier}</span>
        </p>
        <h2 className="text-lg font-semibold text-ink">{b.name}</h2>
        <p className="text-sm text-ink-dim">{b.ascendancy ? `${b.className} · ${b.ascendancy}` : b.className}</p>
      </div>
      <dl className="grid grid-cols-3 gap-2 text-sm">
        <div>
          <dt className="text-ink-dim">Difficulty</dt>
          <dd className="text-ink">
            <span aria-hidden="true">{"●".repeat(DOTS[b.difficulty])}{"○".repeat(3 - DOTS[b.difficulty])}</span>{" "}
            <span className="capitalize">{b.difficulty}</span>
          </dd>
        </div>
        <div>
          <dt className="text-ink-dim">Budget</dt>
          <dd className="text-ink">{BUDGET[b.budget]}</dd>
        </div>
        <div>
          <dt className="text-ink-dim">Level</dt>
          <dd className="text-ink">{b.level}</dd>
        </div>
      </dl>
      <p className="text-sm text-ink"><strong>How it plays:</strong> {b.whyEasy}</p>
      {pro ? <p className="text-sm text-ink" data-testid="build-why-rank"><strong>Why this rank:</strong> {b.whyRank}</p> : null}
      <p className="text-sm text-ink-dim"><strong>Watch out:</strong> {b.watchOut}</p>
      <div className="flex flex-col gap-1 text-xs text-ink-dim">
        <a className="text-accent underline" href={b.pobUrl} rel="noopener noreferrer" target="_blank">PoB on poe2db</a>
        {pro && b.source.note ? <span className="block">{b.source.note}</span> : null}
      </div>
      <button type="button" className="btn btn-primary mt-auto" onClick={onUse} aria-pressed={chosen}>
        {chosen ? "Your build" : "Use this build"}
      </button>
    </li>
  );
}

export function BuildPicker() {
  const { chosenBuildId, setChosenBuildId, proDetail } = usePrefs();
  // The static HTML is the unfiltered list (no Suspense bailout, so the cards are in out/builds/index.html). The
  // query (/start links here with ?difficulty=easy&leaguestart=1) is applied after hydration, so the first client
  // render matches the HTML.
  const [filters, setFilters] = useState<BuildFilters>(NO_FILTERS);
  useEffect(() => {
    const query = window.location.search.replace(/^\?/, "");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the URL after hydration
    if (query) setFilters(filtersFromQuery(query));
  }, []);

  const shown = filterBuilds(STARTER_BUILDS, filters);
  const chosen = STARTER_BUILDS.find((b) => b.id === chosenBuildId);
  const set = (patch: Partial<BuildFilters>) => setFilters((f) => ({ ...f, ...patch }));

  return (
    <div className="flex flex-col gap-5">
      <div role="note" className="card px-4 py-3 text-sm text-ink" data-testid="rank-banner">
        <p>
          <strong>Ranked on live 1.0, {shortDate(RANKED_ON)}.</strong>{" "}
          <Detail
            text={{
              basic: "Pick a build at your level. Press Use this build to keep it handy on the Campaign page.",
              pro: "Five 1.0 builds, ordered by where these sources agree. Difficulty and budget are our judgement.",
            }}
          />
        </p>
        <ProOnly>
          <ul className="mt-1 list-disc pl-5 text-ink-dim">
            {RANK_SOURCES.map((s) => (
              <li key={s.url}>
                <a className="text-accent underline" href={s.url} rel="noopener noreferrer" target="_blank">{s.name}</a>, {shortDate(s.date)}
              </li>
            ))}
          </ul>
        </ProOnly>
      </div>

      {chosen ? (
        <p className="card flex flex-wrap items-center gap-x-3 px-4 py-3 text-sm" data-testid="chosen-build">
          <span className="text-ink-dim">Your build:</span>
          <strong className="text-ink">{chosen.name} ({chosen.className})</strong>
          <button type="button" className="text-accent underline underline-offset-2" onClick={() => setChosenBuildId(null)}>clear</button>
        </p>
      ) : null}

      <form className="grid grid-cols-2 gap-3 lg:grid-cols-5" aria-label="Build filters" onSubmit={(e) => e.preventDefault()}>
        {SELECTS.map((s) => (
          <label key={s.key} className="flex flex-col gap-1 text-sm text-ink-dim">
            {s.label}
            <select
              className="card px-2 py-2 text-ink"
              value={filters[s.key]}
              onChange={(e) => set({ [s.key]: e.target.value } as Partial<BuildFilters>)}
            >
              <option value="">Any</option>
              {s.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        ))}
        <label className="flex items-end gap-2 pb-2 text-sm text-ink">
          <input type="checkbox" checked={filters.leagueStart} onChange={(e) => set({ leagueStart: e.target.checked })} />
          Good for league start
        </label>
      </form>

      <p className="text-sm text-ink-dim" aria-live="polite" data-testid="result-count">
        {shown.length} {shown.length === 1 ? "build" : "builds"}
      </p>

      {shown.length === 0 ? (
        <div className="card p-6" data-testid="empty-hint">
          <p className="text-ink">No builds match all of these. Loosen a filter.</p>
          <button type="button" className="btn btn-secondary mt-3" onClick={() => setFilters(NO_FILTERS)}>Clear filters</button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 min-[700px]:grid-cols-2 xl:grid-cols-3">
          {shown.map((b) => (
            <Card key={b.id} b={b} chosen={b.id === chosenBuildId} pro={proDetail} onUse={() => setChosenBuildId(b.id)} />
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
