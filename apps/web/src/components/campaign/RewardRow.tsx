"use client";

import type { ReactNode } from "react";
import type { CampaignStep } from "@/data/campaign";
import type { ReliquaryCardData } from "@/data/reliquary";
import { cardDo } from "@/data/reliquaryDetails";
import { cardFace } from "@/lib/reliquary";
import { openPicks } from "@/lib/reliquaryBinder";
import { ReliquaryCard } from "@/components/reliquary/ReliquaryCard";
import { ReliquaryIcon } from "@/components/reliquary/ReliquaryIcon";
import { zoneLine } from "./rewardLabels";

/**
 * A reward step beside its card. What to do is always in view; pressing the card opens it at full size, with the longer
 * text and the bonus picks on its back. A step with a bonus still to pick opens there first. `children` are the step's
 * tips and sources, when it has any.
 */
export function RewardRow({
  step,
  card,
  done,
  next,
  picks,
  onToggle,
  onOpen,
  children,
}: {
  step: CampaignStep;
  card: ReliquaryCardData;
  done: boolean;
  /** The one to go for: full colour, and the only gold button. */
  next: boolean;
  picks: readonly (number | null)[] | undefined;
  onToggle: () => void;
  onOpen: (from: HTMLElement | undefined, back: boolean) => void;
  children?: ReactNode;
}) {
  const face = cardFace(card, picks);
  const toPick = !done && openPicks(card, picks) > 0;
  const text = done ? "Claimed" : toPick ? "Pick a bonus" : "Claim";
  return (
    <li id={step.id} className="reward-row" data-campaign-step={step.id} data-lit={done ? "" : undefined}>
      <ReliquaryCard card={card} lit={done} mark={next ? "next" : undefined} picks={picks} size="row" onPress={(from) => onOpen(from, false)} pressLabel="Open card" />
      <div className="reward-row-body">
        <h3 className="reward-row-name">{card.name}</h3>
        <p className="reward-row-zone" data-step-meta>
          <span data-step-zone>{zoneLine(step) ?? card.zone}</span>
          {step.waypoint === false ? <span> · No waypoint</span> : null}
          {step.tier === "detour" ? <span className="reward-row-detour-line" data-step-detour> · Optional detour</span> : null}
        </p>
        <p className="reward-row-do">{cardDo(step.id)}</p>
        <p className="reward-row-gain" data-reward-badge={step.choice ? "choice" : ""}><ReliquaryIcon icon={card.icon} /><span>{face.reward}</span></p>
        <div className="reward-row-action">
          <button
            type="button"
            className={`btn reward-row-claim ${next && !done ? "btn-primary" : ""}`}
            aria-pressed={done}
            aria-label={`Done: ${step.title}. ${text}`}
            onClick={(e) => (toPick ? onOpen(e.currentTarget.closest("li")?.querySelector<HTMLElement>("[data-card]") ?? undefined, true) : onToggle())}
          >
            {done ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            ) : null}
            {text}
          </button>
          {step.tier === "detour" ? <span className="reward-row-detour-note" data-step-detour>Optional detour</span> : null}
        </div>
      </div>
      {children ? (
        <details className="reward-row-more">
          <summary>Tips and sources<span className="sr-only">: {card.name}</span></summary>
          <div className="space-y-2 pb-1">{children}</div>
        </details>
      ) : null}
    </li>
  );
}
