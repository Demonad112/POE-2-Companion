"use client";

import { useLayoutEffect, useRef } from "react";
import { cardArt, type ReliquaryCardData } from "@/data/reliquary";
import { cardHow, cardTip, pickNote } from "@/data/reliquaryDetails";
import { cardsStill } from "@/lib/cardMotion";
import { cardFace } from "@/lib/reliquary";
import { ReliquaryIcon } from "./ReliquaryIcon";

export interface BigCardProps {
  card: ReliquaryCardData;
  lit: boolean;
  picks?: readonly (number | null)[];
  /** Shows the back. */
  turned: boolean;
  onPick: (choice: number, option: number | null) => void;
  /** The id of the card's name, for the dialog around it. */
  nameId: string;
}

/** The front: the whole picture with the name under it. Without a `reward` the plate holds the name alone. */
export function BigFront({ card, reward, nameId, inert }: { card: ReliquaryCardData; reward?: string; nameId?: string; inert?: boolean }) {
  const Name = nameId ? "h2" : "span";
  return (
    <div className="big-face" inert={inert}>
      <span className="big-keystone" aria-hidden />
      <div className="big-art">
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP from public/ */}
        <img src={cardArt(card.id, "lg")} alt="" width={640} height={800} decoding="async" draggable={false} />
      </div>
      <div className="big-plate">
        <Name id={nameId} className="big-name">{card.name}</Name>
        {reward ? <p><ReliquaryIcon icon={card.icon} /><span>{reward}</span></p> : null}
      </div>
      <span className="big-shine" aria-hidden />
    </div>
  );
}

/** One card, large. The front is the whole picture with the name under it; the back says how to get it and holds the picks. */
export function BigCard({ card, lit, picks, turned, onPick, nameId }: BigCardProps) {
  const inner = useRef<HTMLDivElement>(null);
  const was = useRef(turned);
  const choices = card.choices ?? [];
  const pairs = choices.length > 1;
  const note = pickNote(card.id);
  const tip = cardTip(card.id);
  const face = cardFace(card, picks);

  useLayoutEffect(() => {
    if (was.current === turned) return;
    was.current = turned;
    if (!inner.current || cardsStill()) return;
    const [from, to] = turned ? [0, 180] : [180, 0];
    inner.current.animate(
      [{ transform: `rotateY(${from}deg)` }, { transform: "rotateY(90deg) scale(.93)", offset: 0.42 }, { transform: `rotateY(${to}deg)` }],
      { duration: 620, easing: "cubic-bezier(.35, .05, .2, 1)" },
    );
    inner.current.querySelectorAll(".big-shine").forEach((s) =>
      s.animate([{ transform: "translateX(-190%) skewX(-18deg)" }, { transform: "translateX(230%) skewX(-18deg)" }], { duration: 760, delay: 150, easing: "ease-out" }),
    );
  }, [turned]);

  return (
    <div className="big-card" data-lit={lit} data-card-sheet={card.id}>
      <div ref={inner} className="big-inner" data-turned={turned || undefined}>
        {/* The side facing away is inert, so Tab and screen readers skip it. */}
        <BigFront card={card} reward={face.reward} nameId={nameId} inert={turned} />
        <div className="big-face big-back" data-pairs={pairs || undefined} inert={!turned}>
          <svg className="big-etch" viewBox="0 0 100 148" fill="none" stroke="currentColor" strokeWidth=".35" aria-hidden="true">
            <path d="M5 143V28Q5 5 50 5Q95 5 95 28V143Z" />
          </svg>
          <div className="big-text">
            <h3>{card.zone}</h3>
            <p className="big-act">Act {card.act}</p>
            <span className="big-rule" aria-hidden />
            <p className="big-how">{cardHow(card.id)}</p>
            {tip ? <p className="big-tip">{tip}</p> : null}
            {choices.length ? (
              <div className="big-picks">
                <p className="big-picks-title">{pairs ? "Pick one from each pair" : "Pick one bonus"}</p>
                {choices.map((choice, i) => (
                  <div key={i} role="group" aria-label={pairs ? `Tattoo ${i + 1}` : "Your pick"} className="big-pick-row">
                    {choice.options.map((option, n) => {
                      const on = picks?.[i] === n;
                      return (
                        <button key={option} type="button" className="big-pick" aria-pressed={on} onClick={() => onPick(i, on ? null : n)}>
                          {option}
                        </button>
                      );
                    })}
                  </div>
                ))}
                {note ? <p className="big-tip" data-pick-note>{card.permanentPick ? "Permanent. " : ""}{note}</p> : null}
              </div>
            ) : (
              <p className="big-gain">
                <svg viewBox="0 0 80 80" fill="none" stroke="currentColor" aria-hidden="true">
                  <circle cx="40" cy="40" r="39" strokeWidth=".7" />
                  <circle cx="40" cy="40" r="33.5" strokeWidth="5" strokeDasharray=".8 4.46" />
                  <circle cx="40" cy="40" r="28" strokeWidth=".7" />
                </svg>
                <ReliquaryIcon icon={card.icon} />
                <span>{face.reward}</span>
              </p>
            )}
          </div>
          <span className="big-shine" aria-hidden />
        </div>
      </div>
    </div>
  );
}
