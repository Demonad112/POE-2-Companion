"use client";

import { useState } from "react";
import Link from "@/components/shared/Link";
import { CardFan } from "@/components/reliquary/CardFan";
import type { useReliquary } from "@/hooks/useReliquary";
import { LIVE_PATCH } from "@/lib/constants";
import { litCards } from "@/lib/reliquary";
import { totalsRow } from "@/lib/reliquaryTotals";
import { reliquarySummary } from "./reliquarySummary";

/** Percent of the cards lit, rounded down so it reads 100 only when all are. */
export const litPercent = (lit: number, total: number): number => Math.floor((lit / total) * 100);

/** Newest lit cards in the share fan; the rest show as a count. */
const FAN_MAX = 6;

/** Top of Campaign: the cards lit so far, the four totals, and a plain-text summary to paste to a friend. */
export function ShareCard({ reliquary }: { reliquary: ReturnType<typeof useReliquary> }) {
  const { lit, picks, totals } = reliquary;
  const [status, setStatus] = useState("");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reliquarySummary(lit, totals, LIVE_PATCH));
      setStatus("Summary copied");
    } catch {
      setStatus("Couldn't copy. Allow clipboard access and try again.");
    }
    window.setTimeout(() => setStatus(""), 2500);
  };

  return (
    <section className="share-card" aria-labelledby="share-card-title" data-share-card>
      <div className="share-card-top">
        <div className="min-w-0">
          <h2 id="share-card-title" className="share-card-title">Campaign Reliquary</h2>
          <p className="share-card-sub" data-share-count>
            Patch {LIVE_PATCH} · {totals.lit} / {totals.total} lit
          </p>
        </div>
        <span className="share-card-percent" data-share-percent>{litPercent(totals.lit, totals.total)}%</span>
      </div>

      <div className="share-card-fan">
        <CardFan
          cards={litCards(lit)}
          picks={picks}
          size="share"
          max={FAN_MAX}
          label="Newest lit cards"
          empty={<p className="share-card-empty">Tick a reward below to light its card.</p>}
        />
      </div>

      <dl className="share-card-totals" data-share-totals>
        {totalsRow(totals).map((r) => (
          <div key={r.key} data-share-total={r.key}>
            <dt>{r.label}</dt>
            <dd>{r.value}</dd>
          </div>
        ))}
      </dl>

      <div className="share-card-actions">
        <button type="button" className="btn btn-primary" onClick={() => void copy()}>Copy build summary</button>
        <Link href="/reliquary/" className="btn">Inspect fan</Link>
      </div>
      <p role="status" className="share-card-status">{status}</p>
    </section>
  );
}
