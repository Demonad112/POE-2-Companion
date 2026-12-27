"use client";

import type { ReactNode } from "react";
import type { CampaignStep } from "@/data/campaign";
import type { ReliquaryCardData } from "@/data/reliquary";
import { cardDo } from "@/data/reliquaryDetails";
import type { RewardState } from "@/lib/campaignRoute";
import { cardFace } from "@/lib/reliquary";
import { openPicks } from "@/lib/reliquaryBinder";
import { ReliquaryCard } from "@/components/reliquary/ReliquaryCard";
import { ReliquaryIcon } from "@/components/reliquary/ReliquaryIcon";
import { rewardLabel, zoneLine } from "./rewardLabels";

const Check = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);

/** A bench has no Reliquary card: an anvil in the same frame. */
export const BenchTile = () => (
  <span className="bench-tile" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9h11c0 3 2 4 5 4v1h-7l1 5h2v2H7v-2h2l1-5C7 14 4 12 4 9zM9 5h6M12 3v4" /></svg>
  </span>
);

export interface RewardRowProps {
  step: CampaignStep;
  /** Left out for the two benches. */
  card?: ReliquaryCardData;
  state: RewardState;
  picks: readonly (number | null)[] | undefined;
  onToggle: () => void;
  /** Opens the card at full size, `back` on its bonus picks. */
  onOpen: (from: HTMLElement | undefined, back: boolean) => void;
}

/** What a reward is called, what it gives, and what its button does. */
export function rewardFacts({ step, card, state, picks }: Pick<RewardRowProps, "step" | "card" | "state" | "picks">) {
  const bench = step.rewards?.find((r) => r.kind === "bench");
  const toPick = !!card && state !== "claimed" && openPicks(card, picks) > 0;
  const text = state === "claimed" ? "Claimed" : toPick ? "Pick a bonus" : "Claim";
  return {
    name: card?.name ?? (bench ? rewardLabel(bench) : step.title),
    gives: card ? cardFace(card, picks).reward : "Bench unlock",
    toPick,
    text,
    label: `Done: ${step.title}. ${text}`,
  };
}

/**
 * One stop on the route. The next reward is a panel with the big card and the only gold button; the ones after it are
 * rows with what to do in view; a claimed one is a line that opens to its card and tips. Pressing a card opens it at
 * full size, and a reward with a bonus still to pick opens there first. `children` are the step's tips and sources.
 */
export function RewardRow({ step, card, state, picks, onToggle, onOpen, children }: RewardRowProps & { children?: ReactNode }) {
  const { name, gives, toPick, text, label } = rewardFacts({ step, card, state, picks });
  const row = { id: step.id, className: "reward-row", "data-campaign-step": step.id, "data-state": state };
  const steps = card ? cardDo(step.id) : step.description;

  if (state === "claimed") {
    return (
      <li {...row} data-lit="">
        <details className="reward-done">
          <summary><h3 className="reward-row-name">{name}</h3></summary>
          <div className="reward-done-body">
            <p>{zoneLine(step) ?? card?.zone}. {steps}</p>
            {children}
            {card ? <button type="button" className="btn" onClick={(e) => onOpen(e.currentTarget, false)}>Open card</button> : null}
          </div>
        </details>
        <button type="button" className="reward-done-claim" aria-pressed aria-label={label} onClick={onToggle}>
          <span data-reward-badge="">{gives}</span>
          <Check />
        </button>
      </li>
    );
  }

  const next = state === "next";
  return (
    <li {...row}>
      {card ? (
        <ReliquaryCard card={card} lit={false} mark={state === "open" ? undefined : state} picks={picks} size={next ? "lead" : "row"} onPress={(from) => onOpen(from, false)} pressLabel="Open card" />
      ) : (
        <BenchTile />
      )}
      <div className="reward-row-body">
        <h3 className="reward-row-name">{name}</h3>
        <p className="reward-row-zone" data-step-meta>
          {next ? <><b>Next</b> in </> : state === "missed" ? <><b className="reward-row-missed">Missed</b> in </> : null}
          <span data-step-zone>{zoneLine(step) ?? card?.zone}</span>
          {step.waypoint === false ? <span> · No waypoint</span> : null}
          {step.tier === "detour" ? <span className="reward-row-detour-line" data-step-detour> · Optional detour</span> : null}
        </p>
        <p className="reward-row-do">{steps}</p>
      </div>
      <div className="reward-row-end">
        <p className="reward-row-gain" data-reward-badge={step.choice ? "choice" : ""}>{card ? <ReliquaryIcon icon={card.icon} /> : null}<span>{gives}</span></p>
        <div className="reward-row-action">
          <button
            type="button"
            className={`btn reward-row-claim ${next ? "btn-primary" : ""}`}
            aria-pressed={false}
            aria-label={label}
            onClick={(e) => (toPick ? onOpen(e.currentTarget.closest("li")?.querySelector<HTMLElement>("[data-card]") ?? undefined, true) : onToggle())}
          >
            {text}
          </button>
          {step.tier === "detour" ? <span className="reward-row-detour-note" data-step-detour>Optional detour</span> : null}
        </div>
      </div>
      {children ? (
        <details className="reward-row-more">
          <summary>Tips and sources<span className="sr-only">: {name}</span></summary>
          <div className="space-y-2 pb-1">{children}</div>
        </details>
      ) : null}
    </li>
  );
}
