"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import Link from "@/components/shared/Link";
import type { OpenCard } from "@/components/reliquary/CardView";
import type { LiveFanProps } from "@/components/reliquary/LiveFan";
import type { useReliquary } from "@/hooks/useReliquary";
import { cardFace, litCards } from "@/lib/reliquary";
import { totalsRow } from "@/lib/reliquaryTotals";

/** Loads after the page, like Home's hand. Its space is held, and if it can't load the card still shows the totals. */
const LiveFan = dynamic<LiveFanProps>(() => import("@/components/reliquary/LiveFan").then((m) => m.LiveFan).catch(() => () => null), { ssr: false });

/** The cards claimed so far, to slide through and open, and the four totals. One line until there is a card. Its title leads to the binder. */
export function ShareCard({ reliquary, onOpen }: { reliquary: ReturnType<typeof useReliquary>; onOpen: (open: OpenCard) => void }) {
  const { lit, picks, totals } = reliquary;
  const [raisedId, setRaisedId] = useState<string | null>(null);
  const cards = litCards(lit);
  const raised = cards.find((c) => c.id === raisedId);

  return (
    <section className="share-card" aria-labelledby="share-card-title" data-share-card data-empty={cards.length ? undefined : ""}>
      {cards.length ? (
        <div className="share-card-fan">
          <LiveFan
            cards={cards}
            picks={picks}
            kind="deal"
            onRaise={setRaisedId}
            onOpen={(id, from) => onOpen({ id, from, list: cards.map((c) => c.id) })}
            label="Claimed cards, newest last"
          />
        </div>
      ) : null}
      <div className="share-card-top">
        <h2 id="share-card-title" className="share-card-title">
          <Link href="/reliquary/">
            <span className="sr-only">Open the binder: </span>Reliquary
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </Link>
        </h2>
        {raised ? <p className="share-card-sub">{raised.name}, {cardFace(raised, picks[raised.id]).reward}</p> : null}
        <p className={raised ? "sr-only" : "share-card-sub"} data-share-count>
          {totals.lit} of {totals.total} cards
        </p>
      </div>
      {cards.length ? (
        <dl className="share-card-totals" data-share-totals>
          {totalsRow(totals).map((r) => (
            <div key={r.key} data-share-total={r.key}>
              <dt>{r.label}</dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}
