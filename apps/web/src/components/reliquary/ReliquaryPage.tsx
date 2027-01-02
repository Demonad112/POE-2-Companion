"use client";

import { useEffect, useRef, useState } from "react";
import { RELIQUARY_CARDS, cardArt, type ReliquaryCardData } from "@/data/reliquary";
import { useReliquary } from "@/hooks/useReliquary";
import { liftCard } from "@/lib/bookMotion";
import { cardsStill } from "@/lib/cardMotion";
import { cardFace, litCards } from "@/lib/reliquary";
import { actCards, actDone, actGains, binderState, claimChange, openPicks, shortReward, type Act } from "@/lib/reliquaryBinder";
import { Book } from "./Book";
import { CardView, type OpenCard } from "./CardView";
import { LiveFan } from "./LiveFan";
import { ReliquaryCard } from "./ReliquaryCard";
import { Sheet } from "./Sheet";
import { TotalsList, TotalsSheet } from "./Totals";

type View = ({ kind: "card" } & OpenCard) | { kind: "totals" } | { kind: "missed" } | { kind: "win"; act: Act };

export function ReliquaryPage() {
  const reliquary = useReliquary();
  const { lit, picks, totals, setDone, setPick, claim, reset, undo } = reliquary;
  const [act, setAct] = useState<Act | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [raisedId, setRaisedId] = useState<string | null>(null);
  /** What the last claim or reset did, shown with Undo until the next action. `land` drops the newest card into the hand. */
  const [did, setDid] = useState<{ text: string; note?: string; land?: boolean } | null>(null);
  const lead = useRef<HTMLButtonElement>(null);

  // A link to a card (/reliquary/#<step id>) turns the book to its act and opens it.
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
  const hand = litCards(lit);
  const raised = hand.find((c) => c.id === raisedId);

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
  const editCards = () => setView({ kind: "totals" });
  /** `from` is the lead card when Claim was pressed beside it: it flies to the hand. */
  const claimOne = async (card: ReliquaryCardData, from?: HTMLElement | null) => {
    const land = from ? liftCard(from, card.id) : null;
    const result = await claim([card.id]);
    if (!result.ok) return;
    const won = actDone(card.act, new Set(result.state.campaign?.doneStepIds));
    const before = new Set(result.before.campaign?.doneStepIds);
    setAct(null);
    if (!before.has(card.id)) {
      setDid({ text: `${card.name} claimed`, note: claimChange(card, before, result.before.campaign?.picks ?? {}), land: !land && !cardsStill() });
      if (land && !won) requestAnimationFrame(land);
    }
    close();
    if (won) setView({ kind: "win", act: card.act });
  };
  const go = (card: ReliquaryCardData) => (openPicks(card, picks[card.id]) ? openCard(card, { from: lead.current ?? undefined, back: true }) : claimOne(card, lead.current));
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
            : `${shortReward(missed[0]!, picks[missed[0]!.id])}, Act ${missed[0]!.act}, ${missed[0]!.zone}`}
        </span>
      </span>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </button>
  ) : null;

  return (
    <div className="rlq" data-reliquary>
      <header className="rlq-head">
        <h1>Campaign Reliquary</h1>
        <p data-lit-count>{totals.lit} of {totals.total} claimed</p>
        {next ? <button type="button" className="rlq-link" onClick={editCards}><span className="rlq-wide">Already past</span><span className="rlq-phone">Past</span> Act {next.act}?</button> : null}
      </header>

      <Book act={shown} lit={lit} picks={picks} next={next} missed={missed} lead={lead} onAct={(a) => { setAct(a); setDid(null); }} onOpen={(card, from) => openCard(card, { from })} onGo={go} />

      {missedBar}

      <section className="rlq-hand" aria-label="Your claimed cards" data-new={did?.land ? "" : undefined}>
        <LiveFan
          cards={hand}
          picks={picks}
          kind="hand"
          onRaise={setRaisedId}
          onOpen={(id, from) => openCard(hand.find((c) => c.id === id)!, { from }, hand)}
          label="Claimed cards, newest last"
          empty={<div className="rlq-empty">{[-2, -1, 1, 2, 0].map((n) => <span key={n} aria-hidden style={{ rotate: `${n * 11}deg` }} />)}<p>Claimed cards land here</p></div>}
        />
        <p className={did ? "rlq-raised invisible" : "rlq-raised"}>{raised ? <><strong>{raised.name}</strong> {cardFace(raised, picks[raised.id]).reward}</> : null}</p>
      </section>

      {/* Outside the hand, so that Undo stays on screen while the hand is below it. */}
      <div role="status" className="contents">
        {did && undo ? (
          <div className="rlq-did">
            <span><strong>{did.text}</strong>{did.note ? <span>{did.note}</span> : null}</span>
            <button
              type="button"
              className="btn"
              onClick={async () => {
                if ((await undo()).ok) setDid(null);
              }}
            >
              Undo
            </button>
          </div>
        ) : null}
      </div>

      <section className="rlq-ledger" aria-label="Totals">
        <TotalsList totals={totals} />
        <button type="button" className="rlq-link" onClick={editCards}>Edit claimed cards</button>
      </section>

      {view?.kind === "card" ? (
        <CardView
          key={view.id}
          open={view}
          lit={lit}
          picks={picks}
          onClaim={(id) => claimOne(RELIQUARY_CARDS.find((c) => c.id === id)!)}
          onUnclaim={async (id) => {
            if (!(await setDone(id, false)).ok) return;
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
          onClaimAct={async (a) => {
            if (!(await claim(actCards(a).map((c) => c.id))).ok) return;
            setAct(null);
            setDid({ text: `Act ${a} claimed`, note: actGains(a), land: !cardsStill() });
          }}
          onReset={async () => {
            if (!(await reset()).ok) return;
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
            <button type="button" className="btn btn-primary" onClick={close}>{all ? "Back to the Reliquary" : `Open Act ${next!.act}`}</button>
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}
