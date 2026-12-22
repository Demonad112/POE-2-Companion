import Link from "next/link";

/**
 * The /dashboard/ page while Farm is hidden (`FARM_PUBLIC`, src/lib/farmAvailability.ts): no planner, Quick Picks,
 * rankings, bosses, meta or milestones, only the way to the visible endgame guides. Saved loadouts stay in this browser.
 */
export function FarmHold() {
  return (
    <section data-testid="farm-hold" data-surface="data" className="card flex max-w-3xl flex-col gap-3 p-6">
      <h2 className="font-heading text-lg font-semibold tracking-[0.06em] text-ink uppercase">Where to go next</h2>
      <p className="text-sm leading-relaxed text-ink-dim">
        The checklist shows your next step. The Atlas planner shows which nodes to take and which to skip.
      </p>
      <p className="text-sm leading-relaxed text-ink-dim">Saved farm plans stay in this browser and in progress exports.</p>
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
