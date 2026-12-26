"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Link from "@/components/shared/Link";
import { RELIQUARY_CARDS } from "@/data/reliquary";
import { CARD_EASE, cardsStill } from "@/lib/cardMotion";
import { openPicks } from "@/lib/reliquaryBinder";
import type { Picks } from "@/lib/types";
import { BigCard } from "./BigCard";

export interface OpenCard {
  id: string;
  /** The cards to go through with a swipe or the arrows, this one included. */
  list: readonly string[];
  /** The button the card was opened from: it grows out of it and goes back into it. */
  from?: HTMLElement;
  /** Opens on the back, where the bonus picks are. */
  back?: boolean;
}

export interface CardViewProps {
  open: OpenCard;
  lit: ReadonlySet<string>;
  picks: Picks;
  onClaim: (id: string) => void;
  onUnclaim: (id: string) => void;
  onPick: (id: string, choice: number, option: number | null) => void;
  onClose: () => void;
  /** Links to the card's row on Campaign (not needed on Campaign itself). */
  checklistLink?: boolean;
}

/** Leans once per visit to show that a card has a back. */
let hinted = false;

/** Where `card` must start to lie exactly on `from`, tilt included. */
function placeOn(card: HTMLElement, from: HTMLElement): string | null {
  const to = card.getBoundingClientRect();
  const at = from.getBoundingClientRect();
  if (!from.isConnected || !at.width) return null;
  const slot = from.closest("li");
  const m = new DOMMatrixReadOnly(slot ? getComputedStyle(slot).transform : "none");
  const turn = (Math.atan2(m.b, m.a) * 180) / Math.PI;
  const x = at.left + at.width / 2 - (to.left + to.width / 2);
  const y = at.top + at.height / 2 - (to.top + to.height / 2);
  return `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${(from.offsetWidth * Math.hypot(m.a, m.b)) / card.offsetWidth})`;
}
/** The same card on the page behind, when it is there to go back to. */
function cardOnPage(id: string): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>(`button[data-card="${id}"]`)].find((b) => {
    const r = b.getBoundingClientRect();
    return r.width > 0 && r.top < window.innerHeight && r.bottom > 0;
  });
}

/**
 * A card at full size: tap it to turn it over, swipe sideways for the next one, pull it down or tap beside it to put it
 * back. The buttons under it and the keyboard do the same. A native modal <dialog>, like `Sheet`.
 */
export function CardView({ open, lit, picks, onClaim, onUnclaim, onPick, onClose, checklistLink }: CardViewProps) {
  const [id, setId] = useState(open.id);
  const [turned, setTurned] = useState(open.back ?? false);
  const dialog = useRef<HTMLDialogElement>(null);
  const flying = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const home = useRef<HTMLElement | undefined>(open.from);
  const busy = useRef(false);
  const press = useRef<{ x: number; y: number; time: number; onCard: boolean; way?: "x" | "y" } | null>(null);

  const card = RELIQUARY_CARDS.find((c) => c.id === id)!;
  const place = open.list.indexOf(id);
  const isLit = lit.has(id);
  const left = openPicks(card, picks[id]);

  useLayoutEffect(() => {
    const el = dialog.current!;
    if (!el.open) el.showModal();
    // On the dialog, not on its first button: a card just opened has nothing selected yet.
    el.focus({ preventScroll: true });
    return () => {
      home.current?.style.removeProperty("visibility");
      if (el.open) el.close();
    };
  }, []);
  useEffect(() => {
    const el = flying.current!;
    if (cardsStill()) return;
    const from = home.current && placeOn(el, home.current);
    const moves: Animation[] = [];
    if (from) {
      home.current!.style.visibility = "hidden";
      moves.push(el.animate([{ transform: from }, { transform: "none" }], { duration: 560, easing: CARD_EASE }));
    } else moves.push(el.animate([{ transform: "translateY(40px) scale(.94)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: CARD_EASE }));
    moves.push(bar.current!.animate([{ transform: "translateY(16px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, delay: 160, fill: "backwards", easing: CARD_EASE }));
    if (!hinted && !open.back) {
      hinted = true;
      moves.push(
        el.querySelector(".big-inner")!.animate([{ transform: "rotateY(0deg)" }, { transform: "rotateY(-24deg)" }, { transform: "rotateY(0deg)" }], { duration: 900, delay: 620, easing: "ease-in-out" }),
      );
    }
    return () => moves.forEach((m) => m.cancel());
  }, [open.back]);

  const close = useCallback(() => {
    const el = flying.current;
    if (busy.current || !el) return;
    if (cardsStill()) return onClose();
    busy.current = true;
    dialog.current!.dataset.closing = "";
    const to = home.current && placeOn(el, home.current);
    if (turned) el.querySelector(".big-inner")!.animate([{ transform: "rotateY(180deg)" }, { transform: "rotateY(0deg)" }], { duration: 300, fill: "forwards", easing: "ease-out" });
    const start = { transform: el.style.transform || "none", opacity: 1 };
    el.animate([start, to ? { transform: to, opacity: 1 } : { transform: "translateY(60px) scale(.92)", opacity: 0 }], {
      duration: to ? 340 : 220,
      fill: "forwards",
      easing: "cubic-bezier(.3, 0, .2, 1)",
    }).finished.then(onClose, onClose);
  }, [onClose, turned]);

  const go = (by: -1 | 1): boolean => {
    const next = open.list[place + by];
    const el = flying.current;
    if (!next || !el || busy.current) return false;
    const show = () => {
      home.current?.style.removeProperty("visibility");
      home.current = cardOnPage(next);
      setTurned(false);
      setId(next);
    };
    if (cardsStill()) {
      el.style.transform = "";
      show();
      return true;
    }
    busy.current = true;
    const off = window.innerWidth;
    const out = el.animate([{ transform: el.style.transform || "none" }, { transform: `translateX(${-by * off}px) rotate(${-by * 14}deg)` }], { duration: 200, easing: "ease-in", fill: "forwards" });
    const arrive = () => {
      busy.current = false;
      if (!el.isConnected) return;
      el.style.transform = "";
      show();
      out.cancel();
      el.animate([{ transform: `translateX(${by * off * 0.8}px) rotate(${by * 10}deg)` }, { transform: "none" }], { duration: 380, easing: CARD_EASE });
    };
    out.finished.then(arrive, () => {});
    return true;
  };

  const down = (e: ReactPointerEvent) => {
    if (!(e.target instanceof Element) || e.target.closest("button, a") || busy.current) return;
    press.current = { x: e.clientX, y: e.clientY, time: e.timeStamp, onCard: !!e.target.closest(".big-card") };
  };
  const move = (e: ReactPointerEvent<HTMLElement>) => {
    const p = press.current;
    if (!p) return;
    const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
    if (!p.way) {
      if (Math.hypot(dx, dy) < 8) return;
      p.way = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    flying.current!.style.transform = p.way === "x" ? `translateX(${dx}px) rotate(${dx * 0.035}deg)` : `translateY(${Math.max(0, dy)}px)`;
  };
  const settle = () => {
    const el = flying.current!;
    const from = el.style.transform;
    el.style.transform = "";
    if (from && !cardsStill()) el.animate([{ transform: from }, { transform: "none" }], { duration: 320, easing: CARD_EASE });
  };
  const up = (e: ReactPointerEvent) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
    if (!p.way) return p.onCard ? setTurned(!turned) : close();
    const quick = Math.abs(dx) / Math.max(1, e.timeStamp - p.time) > 0.5;
    if (p.way === "x" && (quick || Math.abs(dx) > 80) && go(dx < 0 ? 1 : -1)) return;
    if (p.way === "y" && dy > 90) return close();
    settle();
  };

  return (
    <dialog
      ref={dialog}
      className="card-view"
      tabIndex={-1}
      aria-labelledby="rlq-card-name"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
    >
      <div
        className="card-view-stage"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          press.current = null;
          settle();
        }}
      >
        <div ref={flying} className="card-view-card">
          <BigCard key={id} card={card} lit={isLit} picks={picks[id]} turned={turned} onPick={(choice, option) => onPick(id, choice, option)} nameId="rlq-card-name" />
        </div>
        <div ref={bar} className="card-view-bar">
          <button type="button" className="btn" aria-label="Previous card" disabled={place <= 0} onClick={() => go(-1)}><Arrow d="M15 5l-7 7 7 7" /></button>
          <button type="button" className="btn" onClick={() => setTurned(!turned)}>{turned ? "See the art" : "How to get it"}</button>
          {isLit ? (
            <button type="button" className="btn btn-quiet" aria-label="Claimed. Mark as not claimed" onClick={() => onUnclaim(id)}><Arrow d="M5 12.5l4.5 4.5L19 7.5" />Claimed</button>
          ) : left ? (
            <button type="button" className="btn btn-primary" aria-label={left > 1 ? `Pick ${left} bonuses to claim` : "Pick a bonus to claim"} onClick={() => setTurned(true)}>{left > 1 ? `Pick ${left}` : "Pick a bonus"}</button>
          ) : (
            <button type="button" className="btn btn-primary" aria-label="Claim card" onClick={() => onClaim(id)}>Claim</button>
          )}
          <button type="button" className="btn" aria-label="Next card" disabled={place >= open.list.length - 1} onClick={() => go(1)}><Arrow d="M9 5l7 7-7 7" /></button>
          {checklistLink ? <Link href={`/campaign/#${id}`} className="card-view-link">View in checklist</Link> : null}
        </div>
      </div>
      <p className="card-view-count" aria-live="polite"><span className="sr-only">{card.name}, </span>{place + 1} of {open.list.length}</p>
      <button type="button" className="card-view-close" aria-label="Close" onClick={close}><Arrow d="M6 6l12 12M18 6L6 18" size={24} /></button>
    </dialog>
  );
}

function Arrow({ d, size = 20 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
