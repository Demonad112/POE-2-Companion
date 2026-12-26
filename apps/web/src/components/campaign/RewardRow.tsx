"use client";

import type { ReactNode } from "react";
import Link from "@/components/shared/Link";
import type { CampaignStep } from "@/data/campaign";
import type { ReliquaryCardData } from "@/data/reliquary";
import { cardFace } from "@/lib/reliquary";
import { ReliquaryCard } from "@/components/reliquary/ReliquaryCard";
import { choiceNote, zoneLine } from "./rewardLabels";

type Pick = readonly (number | null)[] | undefined;

/** The bonuses a choice card offers, one group per pick. Tapping the chosen one again clears it. */
function Picks({ step, card, pick, onPick }: { step: CampaignStep; card: ReliquaryCardData; pick: Pick; onPick: (choice: number, option: number | null) => void }) {
  if (!step.choice || !card.choices) return null;
  const many = card.choices.length > 1;
  return (
    <div className="space-y-2 border-l-2 border-accent/50 pl-3 text-sm" data-step-choice>
      {card.choices.map((c, i) => {
        const label = many ? `Choice ${i + 1} of ${card.choices!.length}` : "Pick one";
        return (
          <div key={label} role="group" aria-label={`${card.name}: ${label}`}>
            <p className="text-ink-dim">{label}:</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {c.options.map((o, n) => {
                const on = pick?.[i] === n;
                return (
                  <button key={o} type="button" className="reward-pick" aria-pressed={on} onClick={() => onPick(i, on ? null : n)}>
                    {o}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      <p className="text-xs text-ink-mute" data-choice-note={step.choice.changeable}>
        {choiceNote(step.choice)}
      </p>
    </div>
  );
}

/**
 * A reward step as its card: thumbnail, name, bonus, zone and reward, and a round tick. The tick's tap area covers the
 * whole row; "How to get it" below is its own control and holds the step's guide text (`children`).
 */
export function RewardRow({
  step,
  card,
  done,
  open,
  pick,
  onToggle,
  onPick,
  why,
  children,
}: {
  step: CampaignStep;
  card: ReliquaryCardData;
  done: boolean;
  /** Linked to (`/campaign/#<id>`): starts with its details open. */
  open: boolean;
  pick: Pick;
  onToggle: () => void;
  onPick: (choice: number, option: number | null) => void;
  why: ReactNode;
  children: ReactNode;
}) {
  const face = cardFace(card, pick);
  return (
    <li id={step.id} className="reward-row" data-campaign-step={step.id} data-lit={done ? "" : undefined}>
      <div className="reward-row-main">
        <span className="reward-row-thumb" aria-hidden="true">
          <ReliquaryCard card={card} lit={done} size="thumb" />
        </span>
        <div className="reward-row-body">
          <p className="reward-row-name">
            <span>{card.name}</span>
            <span className="reward-row-stat">{face.stat}</span>
          </p>
          <p className="reward-row-sub" data-step-meta>
            <span data-step-zone>{zoneLine(step) ?? card.zone}</span>
            {step.waypoint === false ? <span> · No waypoint</span> : null}
            {" · "}
            <span data-reward-badge={step.choice ? "choice" : ""}>{face.reward}</span>
          </p>
        </div>
        <button type="button" className="reward-row-tick" aria-pressed={done} aria-label={`Done: ${step.title}`} onClick={onToggle}>
          <span className="mark" aria-hidden="true" />
        </button>
      </div>
      <details className="reward-row-details" open={open}>
        <summary>
          How to get it<span className="sr-only">: {card.name}</span>
          {step.tier === "detour" ? <span className="reward-row-detour" data-step-detour>Optional detour</span> : null}
        </summary>
        <div className="space-y-2 border-t border-line px-3 py-3">
          <p className="text-sm font-medium text-ink">{step.title}</p>
          <p className="text-sm text-ink">{why}</p>
          <Picks step={step} card={card} pick={pick} onPick={onPick} />
          {children}
          <Link href={`/reliquary/#${step.id}`} className="flex min-h-11 w-fit items-center text-sm text-accent underline underline-offset-2">
            See the full card
          </Link>
        </div>
      </details>
    </li>
  );
}
