"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import Link from "@/components/shared/Link";
import type { ReliquaryCardData } from "@/data/reliquary";
import { cardDo, cardHow } from "@/data/reliquaryDetails";
import { copyPage, turnPage } from "@/lib/bookMotion";
import { ACTS, actCards, leadReward, openPicks, shortReward, type Act } from "@/lib/reliquaryBinder";
import type { Picks } from "@/lib/types";
import { BigFront } from "./BigCard";
import { ReliquaryCard } from "./ReliquaryCard";

export interface BookProps {
  /** The act the right page is open at. */
  act: Act;
  lit: ReadonlySet<string>;
  picks: Picks;
  next: ReliquaryCardData | null;
  missed: readonly ReliquaryCardData[];
  /** The lead card's button, for the flight to the hand. */
  lead: RefObject<HTMLButtonElement | null>;
  onAct: (act: Act) => void;
  onOpen: (card: ReliquaryCardData, from: HTMLElement) => void;
  /** Claims the next card, or opens its picks. */
  onGo: (card: ReliquaryCardData) => void;
}

/** The Reliquary as an open book: the card to get next on the left page, its act on the right, act tabs on the edge. */
export function Book({ act, lit, picks, next, missed, lead, onAct, onOpen, onGo }: BookProps) {
  const have = (a: Act) => actCards(a).filter((c) => lit.has(c.id)).length;
  return (
    <div className="rlq-book">
      <section className="rlq-next" aria-labelledby="rlq-next-title" data-next={next?.id ?? "done"}>
        {next ? <Lead card={next} picks={picks[next.id]} button={lead} onOpen={onOpen} onGo={onGo} /> : (
          <div className="rlq-done">
            <h2 id="rlq-next-title">All 26 claimed</h2>
            <p>Every permanent campaign bonus is yours. Your endgame starts at the Checklist.</p>
            <Link href="/checklist" className="btn btn-primary">Open the Checklist</Link>
          </div>
        )}
      </section>

      <div role="group" aria-label="Act" className="rlq-tabs">
        {ACTS.map((a) => {
          const gap = missed.some((c) => c.act === a);
          return (
            <button key={a} type="button" aria-pressed={a === act} data-gap={gap || undefined} data-full={have(a) === actCards(a).length || undefined} onClick={() => onAct(a)}>
              <strong><span className="sr-only">Act </span>{a}</strong>
              <span>{have(a)}/{actCards(a).length}<span className="sr-only"> claimed{gap ? ", has a missed card" : ""}</span></span>
            </button>
          );
        })}
      </div>

      <ActPage act={act} lit={lit} picks={picks} next={next} missed={missed} onOpen={onOpen} />
    </div>
  );
}

function Lead({ card, picks, button, onOpen, onGo }: { card: ReliquaryCardData; picks?: Picks[string]; button: BookProps["lead"]; onOpen: BookProps["onOpen"]; onGo: BookProps["onGo"] }) {
  const open = openPicks(card, picks);
  return (
    <>
      <button ref={button} type="button" className="rlq-lead" data-card={card.id} onClick={(e) => onOpen(card, e.currentTarget)}>
        <span className="sr-only">{card.name}, next. Open card</span>
        {/* The one to get is in full colour, like a lit card. */}
        <span className="big-card" data-lit="true" data-lead aria-hidden><BigFront card={card} /></span>
      </button>
      <div className="rlq-lead-side">
        <div className="rlq-lead-text">
          <h2 id="rlq-next-title">{leadReward(card, picks)}</h2>
          <p className="rlq-lead-where">Act {card.act}, {card.zone}</p>
          <p className="rlq-lead-how"><span className="rlq-wide">{cardHow(card.id)}</span><span className="rlq-phone">{cardDo(card.id)}</span></p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => onGo(card)} aria-label={open > 1 ? `Pick ${open} bonuses for ${card.name}` : open ? `Pick a bonus for ${card.name}` : `Claim ${card.name}`}>
          {open > 1 ? `Pick ${open} bonuses` : open ? "Pick a bonus" : "Claim"}
        </button>
      </div>
    </>
  );
}

/** One act's cards. The next card is on the left page already, so its place here only holds a marker. */
export function ActPage({ act, lit, picks, next, missed, onOpen }: Pick<BookProps, "act" | "lit" | "picks" | "next" | "missed" | "onOpen">) {
  const page = useRef<HTMLDivElement>(null);
  const was = useRef<{ act: Act; copy: HTMLElement } | null>(null);
  useLayoutEffect(() => {
    const before = was.current;
    was.current = { act, copy: copyPage(page.current!) };
    if (before && before.act !== act) turnPage(page.current!, before.copy, act > before.act);
  });

  const cards = actCards(act);
  const left = cards.filter((c) => !lit.has(c.id));
  return (
    <section className="rlq-right" aria-label={`Act ${act}`}>
      <div ref={page} className="rlq-page">
        <h2 className="rlq-page-title">Act {act}</h2>
        <ul className="rlq-cards" data-count={cards.length}>
          {cards.map((c) => (
            <li key={c.id} data-binder-card={c.id}>
              {c.id === next?.id ? (
                <button type="button" className="rlq-mark" onClick={(e) => onOpen(c, e.currentTarget)}>
                  <svg viewBox="0 0 100 148" fill="none" stroke="currentColor" aria-hidden="true">
                    <path d="M8 140V30Q8 9 50 9Q92 9 92 30V140Z" strokeWidth=".6" />
                    <path d="M3 16V3H16M84 3H97V16M97 132V145H84M16 145H3V132" strokeWidth="1.6" />
                    <path d="M50 58l8 12-8 12-8-12z" />
                  </svg>
                  <span><strong>Next</strong> {c.name}</span>
                </button>
              ) : (
                <ReliquaryCard card={c} lit={lit.has(c.id)} mark={missed.includes(c) ? "missed" : undefined} picks={picks[c.id]} size="binder" onPress={(from) => onOpen(c, from)} pressLabel="Open card" />
              )}
            </li>
          ))}
        </ul>
        <p className="rlq-left" data-left={left.length}>
          {left.length ? <><strong>{left.length} to go in Act {act}:</strong> {left.map((c) => shortReward(c, picks[c.id])).join(", ")}</> : <strong>Every card in Act {act} is claimed.</strong>}
        </p>
      </div>
    </section>
  );
}
