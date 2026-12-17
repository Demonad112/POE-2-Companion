import { oneZeroDeltas, patchDeltas } from "@/data/endgameUpdate";
import type { PatchDelta } from "@/lib/types";
import { Accordion } from "@/components/shared/Accordion";
import { SourceFlag } from "@/components/shared/SourceFlag";

function DeltaPanel({
  id,
  title,
  summary,
  nowLabel,
  deltas,
  defaultOpen,
  lazy,
}: {
  id: string;
  title: string;
  summary: string;
  nowLabel: string;
  deltas: PatchDelta[];
  defaultOpen?: boolean;
  /** Mount the rows on first open (or idle); a hash naming a row still opens it. */
  lazy?: boolean;
}) {
  return (
    <Accordion
      id={id}
      title={title}
      summary={summary}
      defaultOpen={defaultOpen}
      lazy={lazy}
      anchors={lazy ? deltas.map((d) => d.id) : undefined}
      badge={
        <span className="border border-line px-1.5 py-0.5 text-[length:var(--fs-11)] text-ink-mute">
          {deltas.length} changes
        </span>
      }
    >
      <ul className="grid gap-2.5">
        {deltas.map((d) => (
          <li key={d.id} id={d.id} className="scroll-mt-28 border border-line bg-surface-raised px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-sm font-semibold text-ink">{d.system}</h3>
              <SourceFlag source={d.source} />
            </div>
            <dl className="mt-1.5 grid gap-1.5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[length:var(--fs-11)] font-semibold uppercase tracking-wide text-ink-mute">Old advice</dt>
                <dd className="text-ink-mute line-through decoration-ink-mute/40">{d.before}</dd>
              </div>
              <div>
                <dt className="text-[length:var(--fs-11)] font-semibold uppercase tracking-wide text-accent">{nowLabel}</dt>
                <dd className="text-ink-dim">{d.now}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </Accordion>
  );
}

/** 0.5.5 rules in this checklist that 1.0 overturned. The steps below are still written for 0.5.5. */
export function OneZeroChangesPanel() {
  return (
    <DeltaPanel
      id="patch-1-0-changes"
      title="0.5.5 → 1.0: what no longer holds"
      summary="The steps below were written for 0.5.5. 1.0 changed how you earn Atlas points, made six maps fail on death and renamed the 3-to-1 bench."
      nowLabel="1.0"
      deltas={oneZeroDeltas}
    />
  );
}

/** Old 0.5.0 guide advice that 0.5.5 overturned, so a stale guide is easy to spot. */
export function PatchChangesPanel() {
  return (
    <DeltaPanel
      id="patch-0-5-5-changes"
      title="0.5.0 → 0.5.5 — what changed in the endgame"
      summary="If an older guide disagrees with this app, check here first: 2 Divinity kills, boss resistances, Rakiata's Flow, Expedition, Delirium."
      nowLabel="0.5.5"
      deltas={patchDeltas}
      lazy
    />
  );
}
