"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePrefs } from "@/hooks/usePrefs";
import {
  NO_FILTERS,
  STARTER_BUILDS,
  filterBuilds,
  filtersFromQuery,
  type BuildFilters,
  type StarterBuild,
} from "@/data/starterBuilds";

const CLASSES = ["Warrior", "Mercenary", "Ranger", "Huntress", "Witch", "Sorceress", "Monk", "Druid", "Duelist", "Shadow"];

const SELECTS: { key: "playStyle" | "difficulty" | "budget" | "className"; label: string; options: [string, string][] }[] = [
  { key: "playStyle", label: "Play style", options: [["minions", "Minions"], ["totems", "Totems"], ["ranged", "Ranged"], ["melee", "Melee"], ["caster", "Caster"]] },
  { key: "difficulty", label: "Difficulty", options: [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]] },
  { key: "budget", label: "Budget", options: [["start", "League start"], ["mid", "Mid"], ["high", "High"]] },
  { key: "className", label: "Class", options: CLASSES.map((c) => [c, c]) },
];

const DOTS = { easy: 1, medium: 2, hard: 3 } as const;
const BUDGET = { start: "League start", mid: "Mid", high: "High" } as const;
const RISK = { low: "Low", medium: "Medium", high: "High", unknown: "Unknown" } as const;

function Card({ b, chosen, onUse, pro }: { b: StarterBuild; chosen: boolean; onUse: () => void; pro: boolean }) {
  return (
    <li className="card flex flex-col gap-3 p-4" data-testid="build-card">
      <div>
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
          <dt className="text-ink-dim">1.0 risk</dt>
          <dd className="text-ink" data-testid="risk-badge">{RISK[b.risk10]}</dd>
        </div>
      </dl>
      <p className="text-sm text-ink"><strong>Why it&apos;s easy:</strong> {b.whyEasy}</p>
      <p className="text-sm text-ink-dim"><strong>Watch out:</strong> {b.watchOut}</p>
      <div className="flex flex-col gap-1 text-xs text-ink-dim">
        <div>
          <span
            title={b.source.note ?? `Prelaunch pick as of patch ${b.source.asOfPatch}; not yet re-ranked on 1.0.`}
            className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-accent/40 bg-accent/10 px-2 py-0.5 text-xs font-medium text-[var(--warn)]"
            data-testid="patch-status-pill"
          >
            Pending · patch {b.source.asOfPatch}
          </span>
        </div>
        {pro && b.source.note ? <span className="block">{b.source.note}</span> : null}
        {pro && b.guideUrl ? (
          <a className="block text-accent underline" href={b.guideUrl} rel="noopener noreferrer" target="_blank">Guide</a>
        ) : null}
      </div>
      {b.placeholder ? (
        // Nothing to play yet: a disabled button keeps the card's shape and says when it can be picked.
        <button type="button" className="btn btn-primary mt-auto" disabled data-testid="build-coming">
          Coming after launch
        </button>
      ) : (
        <button type="button" className="btn btn-primary mt-auto" onClick={onUse} aria-pressed={chosen}>
          {chosen ? "Your build" : "Use this build"}
        </button>
      )}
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
      <p role="note" className="card border-[var(--warn)] px-4 py-3 text-sm text-ink" data-testid="pending-banner">
        <strong>Pending.</strong> These are prelaunch picks from early-access play. They haven&apos;t been re-ranked on live 1.0 yet, so treat them as a starting point.
      </p>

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

      <p className="text-sm text-ink-dim">
        Looking for the ladder meta instead? It is under <Link href="/dashboard" className="text-accent underline">Farm</Link>.
      </p>
    </div>
  );
}
