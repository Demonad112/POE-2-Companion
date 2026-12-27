import { oneZeroDeltas, oneZeroOneDeltas, oneZeroZeroCDeltas, patchDeltas, type PatchDeltaDetail } from "@/data/endgameUpdate";
import type { PatchDelta } from "@/lib/types";
import { Accordion } from "@/components/shared/Accordion";
import { SourceFlag } from "@/components/shared/SourceFlag";
import { Detail } from "@/components/shared/Detail";
import { isShown } from "@/lib/visibleRows";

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
  deltas: (PatchDelta | PatchDeltaDetail)[];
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
                <dd className="text-ink-dim">{typeof d.now === "string" ? d.now : <Detail text={d.now} />}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </Accordion>
  );
}

/** What 1.0.1 (Dec 23) changed, checked against GGG's notes and Hotfixes 1 to 5. */
export function OneZeroOneChangesPanel() {
  return (
    <DeltaPanel
      id="patch-1-0-1-changes"
      title="1.0.0c → 1.0.1: what changed"
      summary="The December 23 patch made Sevira a full pinnacle boss, reworked two Atlas nodes and added a retry button to Conquerors battles. A later hotfix turned off the new Secrets of the Ancients room bonus for now, so it isn't listed."
      nowLabel="1.0.1"
      deltas={oneZeroOneDeltas}
    />
  );
}

/** What GGG's 1.0.0c patch (Dec 17) changed on top of 1.0.0, from GGG's own notes. */
export function OneZeroZeroCChangesPanel() {
  return (
    <DeltaPanel
      id="patch-1-0-0c-changes"
      title="1.0.0 → 1.0.0c: what changed"
      summary="GGG's December 17 patch brought ten endgame maps back, halved troop Gold costs in endgame and shared Supplies with the whole party."
      nowLabel="1.0.0c"
      deltas={oneZeroZeroCDeltas}
    />
  );
}

/** 0.5.5 rules that 1.0 overturned, so a 0.5.5 guide or note is easy to spot. */
export function OneZeroChangesPanel() {
  return (
    <DeltaPanel
      id="patch-1-0-changes"
      title="0.5.5 → 1.0: what no longer holds"
      summary="Many guides, and some notes below, still describe 0.5.5. 1.0 changed how you earn Atlas points, made six maps fail on death and renamed the 3-to-1 bench."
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
      summary="If an older guide disagrees with this app, check here first: the Fortress unlock, boss resistances, Expedition, Delirium and Trial of Chaos."
      nowLabel="0.5.5"
      deltas={patchDeltas.filter(isShown)}
      lazy
    />
  );
}
