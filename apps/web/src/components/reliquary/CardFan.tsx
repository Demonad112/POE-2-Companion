import type { CSSProperties, ReactNode } from "react";
import type { ReliquaryCardData } from "@/data/reliquary";
import { fanLayout } from "@/lib/reliquary";
import type { Picks } from "@/lib/types";
import { ReliquaryCard } from "./ReliquaryCard";

export interface CardFanProps {
  /** Lit cards, left to right, newest last (`litCards`). */
  cards: readonly ReliquaryCardData[];
  picks?: Picks;
  /** Deal only the last N, with "+N" for the rest. */
  max: number;
  /** Shown in place of the fan when there are no cards. */
  empty?: ReactNode;
  /** Names the list for screen readers. */
  label: string;
}

/** Home's picture of the newest cards, held in a slight arc. The fans to slide through are `LiveFan`. */
export function CardFan({ cards, picks, max, empty, label }: CardFanProps) {
  const dealt = cards.slice(Math.max(0, cards.length - max));
  const more = cards.length - dealt.length;
  const layout = fanLayout(dealt.length);

  if (dealt.length === 0) return <>{empty}</>;
  return (
    <div className="rel-fan-wrap">
      <ul className="rel-fan" aria-label={label}>
        {dealt.map((card, i) => (
          <li key={card.id} style={{ "--rot": `${layout[i]!.rot}deg`, "--drop": layout[i]!.drop, "--z": i + 1 } as CSSProperties}>
            <ReliquaryCard card={card} lit picks={picks?.[card.id]} size="peek" />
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
