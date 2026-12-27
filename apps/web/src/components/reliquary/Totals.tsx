"use client";

import { useState } from "react";
import type { useReliquary } from "@/hooks/useReliquary";
import { ACTS, actDone, type Act } from "@/lib/reliquaryBinder";
import { totalsRow, type ReliquaryTotals } from "@/lib/reliquaryTotals";
import { ReliquaryIcon } from "./ReliquaryIcon";
import { Sheet } from "./Sheet";

/** The two figures with a most you can have, which get a meter. */
const MOST = { points: 24, spirit: 100 } as const;

/** The four shared figures (`totalsRow`), then what they leave out: Mana, the charm slot and picked bonuses. */
export function TotalsList({ totals }: { totals: ReliquaryTotals }) {
  const extras = [
    ...(totals.manaPercent ? [`+${totals.manaPercent}% maximum Mana`] : []),
    ...(totals.charmSlots ? [`+${totals.charmSlots} charm ${totals.charmSlots === 1 ? "slot" : "slots"}`] : []),
    ...totals.picks.map((p) => `${p.name}: ${p.text}`),
  ];
  return (
    <>
      <ul className="rlq-totals" aria-label="Bonus totals">
        {totalsRow(totals).map((t) => {
          const most = t.key === "points" || t.key === "spirit" ? { of: MOST[t.key], have: totals[t.key] } : null;
          return (
            <li key={t.key} className="rlq-total" data-total={t.key}>
              <span className="rlq-total-icon" aria-hidden><ReliquaryIcon icon={t.icon} /></span>
              <strong>{t.value}</strong>
              <span>{t.label}{most ? ` of ${most.of}` : ""}</span>
              {most ? <span className="rlq-meter" aria-hidden><span style={{ width: `${(most.have / most.of) * 100}%` }} /></span> : null}
            </li>
          );
        })}
      </ul>
      {extras.length ? (
        <ul className="rlq-extras" aria-label="Other bonuses" data-extras>
          {extras.map((e) => <li key={e}>{e}</li>)}
        </ul>
      ) : null}
    </>
  );
}

export function TotalsSheet({
  reliquary: { lit, totals },
  onClaimAct,
  onReset,
  onClose,
}: {
  reliquary: ReturnType<typeof useReliquary>;
  onClaimAct: (act: Act) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const [asking, setAsking] = useState(false);
  return (
    <Sheet kind="list" labelledBy="rlq-totals-title" onClose={onClose}>
      <h2 id="rlq-totals-title" className="rlq-sheet-title">What your cards give</h2>
      <TotalsList totals={totals} />
      <div className="flex flex-col gap-2">
        <h3 className="text-base font-semibold text-ink">Already past an act? Claim all its cards.</h3>
        <div className="grid grid-cols-6 gap-1.5">
          {ACTS.map((act) => {
            const done = actDone(act, lit);
            return (
              <button key={act} type="button" className="btn btn-quiet rlq-claim-act" aria-label={`Claim every card in Act ${act}`} aria-disabled={done || undefined} onClick={() => !done && onClaimAct(act)}>
                {act}
              </button>
            );
          })}
        </div>
      </div>
      {asking ? (
        <div role="group" aria-label="Start over" className="rlq-ask">
          <p>This clears all your cards and bonus picks here and on Campaign.</p>
          <div className="flex gap-2">
            <button type="button" className="btn btn-quiet flex-1" onClick={() => setAsking(false)}>Keep my cards</button>
            <button type="button" className="btn btn-danger flex-1" onClick={onReset}>Clear all</button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn btn-quiet" aria-disabled={totals.lit === 0 || undefined} onClick={() => totals.lit > 0 && setAsking(true)}>Start over</button>
      )}
    </Sheet>
  );
}
