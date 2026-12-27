"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { ReliquaryCardData } from "@/data/reliquary";
import { FanMotion, type FanKind } from "@/lib/fanMotion";
import type { Picks } from "@/lib/types";
import { ReliquaryCard } from "./ReliquaryCard";

export interface LiveFanProps {
  /** Lit cards, left to right, newest last (`litCards`). All of them are in the fan. */
  cards: readonly ReliquaryCardData[];
  picks?: Picks;
  /** "hand": every card in one arc, and the one under the finger rises. "deal": six in view, slide for the rest. */
  kind: FanKind;
  onOpen: (id: string, button: HTMLElement) => void;
  /** The raised card, or null. */
  onRaise: (id: string | null) => void;
  /** Shown in place of the fan when there are no cards. */
  empty?: ReactNode;
  /** Names the list for screen readers. */
  label: string;
}

/** A fan to go through: slide along it, tap a card to raise it, tap it again to open it. Motion: lib/fanMotion.ts. */
export function LiveFan({ cards, picks, kind, onOpen, onRaise, empty, label }: LiveFanProps) {
  const list = useRef<HTMLUListElement>(null);
  const motion = useRef<FanMotion>(null);
  const [hidden, setHidden] = useState({ older: 0, newer: 0 });
  const latest = useRef({ cards, onOpen, onRaise });
  const ids = cards.map((c) => c.id).join();
  const none = cards.length === 0;

  useLayoutEffect(() => {
    latest.current = { cards, onOpen, onRaise };
  });
  useLayoutEffect(() => {
    if (none || !list.current) return;
    const fan = new FanMotion(list.current, kind, {
      onRaise: (i) => latest.current.onRaise(latest.current.cards[i]?.id ?? null),
      onOpen: (i, button) => latest.current.onOpen(latest.current.cards[i]!.id, button),
      onHidden: setHidden,
    });
    motion.current = fan;
    return () => {
      fan.destroy();
      motion.current = null;
    };
  }, [kind, none]);
  useLayoutEffect(() => motion.current?.sync(), [ids]);

  if (none) return <>{empty}</>;
  return (
    <div className="live-fan-wrap">
      <ul ref={list} className="live-fan" data-kind={kind} aria-label={label}>
        {cards.map((card) => (
          <li key={card.id}>
            <ReliquaryCard card={card} lit picks={picks?.[card.id]} size={kind} onPress={() => {}} pressLabel="Open card" />
          </li>
        ))}
      </ul>
      {hidden.older > 0 && (
        <button type="button" className="live-fan-more" data-side="older" onClick={() => motion.current?.page(-1)}>
          +{hidden.older}<span className="sr-only"> older cards</span>
        </button>
      )}
      {hidden.newer > 0 && (
        <button type="button" className="live-fan-more" data-side="newer" onClick={() => motion.current?.page(1)}>
          +{hidden.newer}<span className="sr-only"> newer cards</span>
        </button>
      )}
    </div>
  );
}
