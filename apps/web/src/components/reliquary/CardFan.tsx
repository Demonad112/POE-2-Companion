"use client";

import type { CSSProperties, ReactNode } from "react";
import type { ReliquaryCardData } from "@/data/reliquary";
import { fanLayout } from "@/lib/reliquary";
import type { Picks } from "@/lib/types";
import { ReliquaryCard } from "./ReliquaryCard";

export interface CardFanProps {
  /** Lit cards, left to right, newest last (`litCards`). Any number: the arc is capped (`fanLayout`). */
  cards: readonly ReliquaryCardData[];
  picks?: Picks;
  /** "binder" overlaps the cards to fit its width; the others are fixed sizes, so set a `max` that fits. */
  size: "binder" | "peek" | "share";
  /** With it the cards are buttons. Without it the fan is a picture. */
  onSelect?: (id: string) => void;
  /** Deal only the last N, with "+N" for the rest (not in "binder", whose page prints the count). */
  max?: number;
  /** Shown in place of the fan when there are no cards. */
  empty?: ReactNode;
  /** Names the list for screen readers. */
  label: string;
}

/** Cards held in a slight arc, newest at the right. */
export function CardFan({ cards, picks, size, onSelect, max, empty, label }: CardFanProps) {
  const dealt = max === undefined ? cards : cards.slice(Math.max(0, cards.length - max));
  const more = cards.length - dealt.length;
  const layout = fanLayout(dealt.length);

  if (dealt.length === 0) return <>{empty}</>;
  return (
    <div className="rel-fan-wrap">
      <ul className="rel-fan" data-size={size} style={{ "--n": dealt.length } as CSSProperties} aria-label={label}>
        {dealt.map((card, i) => (
          <li
            key={card.id}
            style={{ "--rot": `${layout[i]!.rot}deg`, "--drop": layout[i]!.drop, "--z": i + 1 } as CSSProperties}
          >
            <ReliquaryCard
              card={card}
              lit
              picks={picks?.[card.id]}
              size={size}
              {...(onSelect ? { onPress: () => onSelect(card.id), pressLabel: "Open card" } : {})}
            />
          </li>
        ))}
      </ul>
      {more > 0 && size !== "binder" && (
        <span className="rel-more">
          +{more}
          <span className="sr-only"> more</span>
        </span>
      )}
    </div>
  );
}
