"use client";

import { ReliquaryCard } from "@/components/reliquary/ReliquaryCard";
import { actOf } from "@/lib/campaignNext";
import { BenchTile, rewardFacts, type RewardRowProps } from "./RewardRow";

/** Rewards left behind in earlier acts, above the route. One shows in full; more fold to a line, so the next reward stays in view. */
export function MissedRewards({ rows }: { rows: Omit<RewardRowProps, "state">[] }) {
  if (!rows.length) return null;
  const list = (
    <ul className="missed-list">
      {rows.map((r) => {
        const { name, gives, toPick, text, label } = rewardFacts({ ...r, state: "missed" });
        return (
          <li key={r.step.id} className="missed-row" data-missed-step={r.step.id}>
            <span className="missed-card" aria-hidden="true">
              {r.card ? <ReliquaryCard card={r.card} lit={false} mark="missed" size="row" /> : <BenchTile />}
            </span>
            <div className="min-w-0">
              <h3 className="missed-name">{name}</h3>
              <p>
                <b>Missed in Act {actOf(r.step.id)}</b>, {r.step.zone ?? r.card?.zone}
              </p>
              <p>{gives}</p>
            </div>
            <button type="button" className="btn" aria-pressed={false} aria-label={label} onClick={() => (toPick ? r.onOpen(undefined, true) : r.onToggle())}>
              {text}
            </button>
          </li>
        );
      })}
    </ul>
  );
  return (
    <section aria-labelledby="missed-title" className="missed" data-missed>
      {rows.length === 1 ? (
        <>
          <h2 id="missed-title" className="sr-only">Missed reward</h2>
          {list}
        </>
      ) : (
        <details>
          <summary>
            <h2 id="missed-title" className="missed-name">{rows.length} missed rewards</h2>
            <span>From earlier acts</span>
          </summary>
          {list}
        </details>
      )}
    </section>
  );
}
