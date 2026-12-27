"use client";

import type { CampaignRoute } from "@/lib/campaignRoute";

/** The six acts on one gold line, a pip for each reward. The count is in words for screen readers. */
export function RouteNav({ route, act, onPick }: { route: CampaignRoute; act: number; onPick: (act: number) => void }) {
  return (
    <nav aria-label="Acts" className="route-nav">
      {route.acts.map((a) => (
        <button key={a.act} type="button" data-state={a.state} aria-current={a.act === act ? "true" : undefined} onClick={() => onPick(a.act)}>
          <span className="route-node" aria-hidden="true" />
          <span>{a.title}</span>
          <span className="sr-only" data-act-rewards>
            {" "}
            {a.claimed}/{a.steps.length} rewards claimed{a.missed ? `, ${a.missed} missed` : ""}
          </span>
          <span className="route-pips" aria-hidden="true">
            {a.steps.map((s) => (
              <i key={s.id} data-state={s.state} />
            ))}
          </span>
        </button>
      ))}
    </nav>
  );
}
