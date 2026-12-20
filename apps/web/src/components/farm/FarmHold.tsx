import Link from "next/link";

/**
 * The /dashboard/ page while Farm is on hold (`FARM_PUBLIC`, src/lib/farmAvailability.ts): no planner, Quick Picks,
 * rankings, bosses, meta or milestones, only the way to the visible endgame guides. Saved loadouts stay in this browser.
 */
export function FarmHold() {
  return (
    <section data-testid="farm-hold" data-surface="data" className="card flex max-w-3xl flex-col gap-3 p-6">
      <h2 className="font-heading text-lg font-semibold tracking-[0.06em] text-ink uppercase">Back when 1.0 is checked</h2>
      <p className="text-sm leading-relaxed text-ink-dim">
        The farm planner now uses 1.0 tablet rules, but its modifier values and returns are not verified yet, so it stays off for now. Your saved
        loadouts stay in this browser and in progress exports.
      </p>
      <p className="text-sm leading-relaxed text-ink-dim">For endgame now, follow the checklist and plan your Atlas tree.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Link href="/checklist" className="btn btn-primary">
          Open the checklist
        </Link>
        <Link href="/atlas" className="btn btn-quiet">
          Open the Atlas planner
        </Link>
      </div>
    </section>
  );
}
