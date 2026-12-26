"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { ReliquaryCardData } from "@/data/reliquary";
import { fanLayout } from "@/lib/reliquary";
import type { Picks } from "@/lib/types";
import { ReliquaryCard } from "./ReliquaryCard";

export interface CardFanProps {
  /** Lit cards, left to right, newest last (`litCards`). Any number: the arc is capped (`fanLayout`). */
  cards: readonly ReliquaryCardData[];
  picks?: Picks;
  size: "hand" | "peek" | "share";
  spread?: "tight" | "wide";
  /** Stays lifted and ringed, and is scrolled to the middle of the fan when it changes. */
  selectedId?: string;
  /** With it the cards are buttons and the fan scrolls sideways. Without it the fan is a picture: set `max` so it fits. */
  onSelect?: (id: string) => void;
  /** Deal only the last N, with "+N" for the rest. */
  max?: number;
  /** Shown in place of the fan when there are no cards. */
  empty?: ReactNode;
  /** Names the list for screen readers. */
  label: string;
}

/** Cards held in a slight arc. Sideways overflow stays inside the fan and never widens the page. */
export function CardFan({ cards, picks, size, spread = "tight", selectedId, onSelect, max, empty, label }: CardFanProps) {
  const ref = useRef<HTMLUListElement>(null);
  const dealt = max === undefined ? cards : cards.slice(Math.max(0, cards.length - max));
  const more = cards.length - dealt.length;
  const layout = fanLayout(dealt.length);

  // Moves the fan alone (scrollIntoView could move the page too). CSS makes it smooth unless reduced motion is on.
  useEffect(() => {
    const fan = ref.current;
    const item = fan?.querySelector<HTMLElement>(":scope > [data-active]");
    if (fan && item) fan.scrollTo({ left: item.offsetLeft - (fan.clientWidth - item.offsetWidth) / 2 });
  }, [selectedId, dealt.length, spread]);

  if (dealt.length === 0) return <>{empty}</>;
  return (
    <div className="rel-fan-wrap">
      <ul ref={ref} className="rel-fan" data-size={size} data-spread={spread} data-scroll={onSelect ? "" : undefined} aria-label={label}>
        {dealt.map((card, i) => (
          <li
            key={card.id}
            data-active={card.id === selectedId || undefined}
            style={{ "--rot": `${layout[i]!.rot}deg`, "--drop": layout[i]!.drop, "--z": i + 1 } as CSSProperties}
          >
            <ReliquaryCard
              card={card}
              lit
              picks={picks?.[card.id]}
              size={size}
              {...(onSelect ? { onPress: () => onSelect(card.id), selected: card.id === selectedId } : {})}
            />
          </li>
        ))}
      </ul>
      {more > 0 && (
        <span className="rel-more">
          +{more}
          <span className="sr-only"> more</span>
        </span>
      )}
    </div>
  );
}
