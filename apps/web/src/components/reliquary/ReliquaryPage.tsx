"use client";

import { useEffect, useState } from "react";
import Link from "@/components/shared/Link";
import { RELIQUARY_CARDS, cardArt, type ReliquaryCardData } from "@/data/reliquary";
import { cardDo } from "@/data/reliquaryDetails";
import { useReliquary } from "@/hooks/useReliquary";
import { cardFace, litCards } from "@/lib/reliquary";
import { ACTS, actCards, actDone, actGains, binderState, claimChange, openPicks, shortReward, type Act } from "@/lib/reliquaryBinder";
import { CardView, type OpenCard } from "./CardView";
import { LiveFan } from "./LiveFan";
import { ReliquaryCard } from "./ReliquaryCard";
import { Sheet } from "./Sheet";
import { TotalsList, TotalsSheet } from "./Totals";

type View = ({ kind: "card" } & OpenCard) | { kind: "totals" } | { kind: "missed" } | { kind: "win"; act: Act };

export function ReliquaryPage() {
  const reliquary = useReliquary();
  const { lit, picks, totals, toggle, setPick, claim, reset, undo } = reliquary;
  const [act, setAct] = useState<Act | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [raisedId, setRaisedId] = useState<string | null>(null);
  /** What the last claim or reset did. Shown with Undo in place of the hand's own line until the next action. */
  const [did, setDid] = useState<{ text: string; note?: string } | null>(null);

  // A link to a card (/reliquary/#<step id>) turns the binder to its act and opens it.
  useEffect(() => {
    const open = () => {
      const card = RELIQUARY_CARDS.find((c) => c.id === window.location.hash.slice(1));
      if (!card) return;
      setAct(card.act);
      setView({ kind: "card", id: card.id, list: actCards(card.act).map((c) => c.id) });
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  const { now, missed, next } = binderState(lit);
  const all = next === null;
  const shown = act ?? next?.act ?? now;
  const page = actCards(shown);
  const left = page.filter((c) => !lit.has(c.id));
  const hand = litCards(lit);
  const raised = hand.find((c) => c.id === raisedId);
  const mark = (c: ReliquaryCardData) => (c.id === next?.id && !missed.includes(c) ? "next" : missed.includes(c) ? "missed" : undefined);

  const close = () => {
    setView(null);
    // Without this a reload would open the linked card again.
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname + window.location.search);
  };
  /** Opens a card among the others of its act, or among `list`. */
  const openCard = (card: ReliquaryCardData, rest: Omit<OpenCard, "id" | "list"> = {}, list = actCards(card.act)) => {
    setDid(null);
    setView({ kind: "card", id: card.id, list: list.map((c) => c.id), ...rest });
  };
  const claimOne = (card: ReliquaryCardData) => {
    const after = new Set([...lit, card.id]);
    const won = actDone(card.act, after);
    claim([card.id]);
    setAct(null);
    setDid({ text: `${card.name} claimed`, note: claimChange(card, lit, picks) });
    close();
    if (won) setView({ kind: "win", act: card.act });
  };
  const go = (card: ReliquaryCardData) => (openPicks(card, picks[card.id]) ? openCard(card, { back: true }) : claimOne(card));
  const openMissed = () => {
    if (missed.length > 1) return setView({ kind: "missed" });
    setAct(missed[0]!.act);
    openCard(missed[0]!);
  };

  const missedBar = missed.length ? (
    <button type="button" className="rlq-missed" onClick={openMissed} data-missed={missed.length}>
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP from public/ */}
      <img src={cardArt(missed[0]!.id, "sm")} alt="" width={240} height={300} />
      <span className="min-w-0 flex-1">
        <strong>{missed.length > 1 ? `You missed ${missed.length} cards` : `You missed ${missed[0]!.name}`}</strong>
        <span>
          {missed.length > 1
            ? `${missed.slice(0, 2).map((c) => c.name).join(", ")}${missed.length > 2 ? " and more" : ""}`
            : `Act ${missed[0]!.act}, ${missed[0]!.zone}`}
        </span>
      </span>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </button>
  ) : null;

  return (
    <div className="rlq" data-reliquary>
      <h1 className="sr-only">Campaign Reliquary</h1>

      <section className="rlq-next" aria-labelledby="rlq-next-title" data-next={next?.id ?? "done"}>
        {next ? (
          <>
            <ReliquaryCard card={next} lit={false} mark="next" picks={picks[next.id]} size="binder" onPress={(from) => openCard(next, { from })} pressLabel="Open card" />
            <div className="rlq-next-text">
              <h2 id="rlq-next-title">{next.zone}</h2>
              <p>{cardDo(next.id)}</p>
              <p className="rlq-next-reward">{shortReward(next, picks[next.id])}</p>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => go(next)} aria-label={openPicks(next, picks[next.id]) ? `Pick a bonus for ${next.name}` : `Claim ${next.name}`}>
              {openPicks(next, picks[next.id]) ? "Pick" : "Claim"}
            </button>
          </>
        ) : (
          <>
            <div className="rlq-next-text">
              <h2 id="rlq-next-title">All 26 claimed</h2>
              <p>Your endgame starts at the checklist.</p>
            </div>
            <Link href="/checklist" className="btn btn-primary">Checklist</Link>
          </>
        )}
      </section>

      <section className="rlq-binder" aria-label="Binder">
        <div role="group" aria-label="Act" className="rlq-tabs">
          {ACTS.map((a) => {
            const cards = actCards(a);
            const have = cards.filter((c) => lit.has(c.id)).length;
            const gap = missed.some((c) => c.act === a);
            return (
              <button
                key={a}
                type="button"
                aria-pressed={a === shown}
                data-gap={gap || undefined}
                onClick={() => {
                  setAct(a);
                  setDid(null);
                }}
              >
                <strong><span className="sr-only">Act </span>{a}</strong>
                <span>{have}/{cards.length}<span className="sr-only"> claimed{gap ? ", has a missed card" : ""}</span></span>
              </button>
            );
          })}
        </div>
        <div className="rlq-page">
          <ul className="rlq-cards" data-few={page.length < 3 || undefined}>
            {page.map((c) => (
              <li key={c.id} data-binder-card={c.id}>
                <ReliquaryCard card={c} lit={lit.has(c.id)} mark={mark(c)} picks={picks[c.id]} size="binder" onPress={(from) => openCard(c, { from })} pressLabel="Open card" />
              </li>
            ))}
            {page.length < 6 ? (
              <li className="rlq-left" data-left={left.length}>
                <strong>{left.length ? `${left.length} to go` : "All in"}</strong>
                {left.length ? left.slice(0, 3).map((c) => <span key={c.id}>{shortReward(c, picks[c.id])}</span>) : <span>Every card in this act is yours.</span>}
              </li>
            ) : null}
          </ul>
        </div>
      </section>

      {missedBar}

      <section className="rlq-aside" aria-label="Totals"><TotalsList totals={totals} /></section>

      <section className="rlq-hand" aria-label="Your hand" data-new={did ? "" : undefined}>
        <div className="rlq-hand-bar">
          <div className={did ? "sr-only" : "rlq-raised"}>
            {raised ? <strong>{raised.name}, {cardFace(raised, picks[raised.id]).reward}</strong> : null}
            <p data-lit-count>{totals.lit} of {totals.total} in your hand</p>
          </div>
          <div role="status" className="contents">
            {did && undo ? (
              <div className="rlq-did">
                <span><strong>{did.text}</strong>{did.note ? <span>{did.note}</span> : null}</span>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    undo();
                    setDid(null);
                  }}
                >
                  Undo
                </button>
              </div>
            ) : null}
          </div>
          {did ? null : <button type="button" className="rlq-link" onClick={() => setView({ kind: "totals" })}>See totals</button>}
        </div>
        <LiveFan
          cards={hand}
          picks={picks}
          kind="hand"
          onRaise={setRaisedId}
          onOpen={(id, from) => openCard(hand.find((c) => c.id === id)!, { from }, hand)}
          label="Claimed cards, newest last"
          empty={
            <div className="rlq-empty">
              <p>Claimed cards land here.</p>
              <button type="button" className="btn btn-quiet" onClick={() => setView({ kind: "totals" })}>Already past Act 1?</button>
            </div>
          }
        />
      </section>

      {view?.kind === "card" ? (
        <CardView
          key={view.id}
          open={view}
          lit={lit}
          picks={picks}
          onClaim={(id) => claimOne(RELIQUARY_CARDS.find((c) => c.id === id)!)}
          onUnclaim={(id) => {
            toggle(id);
            setDid(null);
            close();
          }}
          onPick={setPick}
          onClose={close}
          checklistLink
        />
      ) : null}
      {view?.kind === "totals" ? (
        <TotalsSheet
          reliquary={reliquary}
          onClaimAct={(a) => {
            claim(actCards(a).map((c) => c.id));
            setAct(null);
            setDid({ text: `Act ${a} claimed`, note: actGains(a) });
          }}
          onReset={() => {
            reset();
            setAct(null);
            setDid({ text: "All cards cleared" });
            close();
          }}
          onClose={close}
        />
      ) : null}
      {view?.kind === "missed" ? (
        <Sheet kind="list" labelledBy="rlq-missed-title" onClose={close}>
          <h2 id="rlq-missed-title" className="rlq-sheet-title">Cards you missed</h2>
          <ul className="flex flex-col gap-2.5">
            {missed.map((c) => (
              <li key={c.id}>
                <button type="button" className="rlq-missed" onClick={() => { setAct(c.act); openCard(c); }}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP from public/ */}
                  <img src={cardArt(c.id, "sm")} alt="" width={240} height={300} />
                  <span className="min-w-0 flex-1"><strong>{c.name}</strong><span>Act {c.act}, {c.zone}</span></span>
                  <em>{shortReward(c, picks[c.id])}</em>
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
      ) : null}
      {view?.kind === "win" ? (
        <Sheet kind="win" labelledBy="rlq-win-title" onClose={close}>
          <div className="rlq-window" aria-hidden>
            <svg viewBox="0 0 334 466" preserveAspectRatio="none">
              <path d="M4 462V190Q4 68 167 4Q330 68 330 190V462Z" />
            </svg>
            <ul>{actCards(view.act).map((c) => <li key={c.id}><ReliquaryCard card={c} lit picks={picks[c.id]} size="peek" /></li>)}</ul>
          </div>
          <div className="rlq-win-text">
            <h2 id="rlq-win-title" className="rlq-sheet-title">{all ? "All 26 cards claimed" : `Act ${view.act} complete`}</h2>
            <p>{all ? "Every permanent campaign bonus is yours." : actGains(view.act)}</p>
            <button type="button" className="btn btn-primary" onClick={close}>{all ? "See your binder" : `Open Act ${next!.act}`}</button>
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}
