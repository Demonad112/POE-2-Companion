import Link from "@/components/shared/Link";
import { cardArt, type ReliquaryCardData } from "@/data/reliquary";
import { cardHow, pickNote } from "@/data/reliquaryDetails";
import { cardFace } from "@/lib/reliquary";
import { openPicks } from "@/lib/reliquaryBinder";
import { ReliquaryIcon } from "./ReliquaryIcon";
import { Sheet } from "./Sheet";

/** One card, large: what it gives, how to get it, its bonus picks and its claim button. */
export function CardSheet({
  card,
  lit,
  picks,
  onClaim,
  onUnclaim,
  onPick,
  onClose,
}: {
  card: ReliquaryCardData;
  lit: boolean;
  picks?: readonly (number | null)[];
  onClaim: () => void;
  onUnclaim: () => void;
  onPick: (choice: number, option: number | null) => void;
  onClose: () => void;
}) {
  const choices = card.choices ?? [];
  const open = openPicks(card, picks);
  const note = pickNote(card.id);
  return (
    <Sheet kind="card" labelledBy="rlq-card-name" onClose={onClose}>
      <div className="rlq-card-art" data-lit={lit}>
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP from public/ */}
        <img src={cardArt(card.id, "lg")} alt="" width={640} height={800} decoding="async" draggable={false} />
      </div>
      <div className="rlq-card-text" data-card-sheet={card.id} data-lit={lit}>
        <div className="text-center">
          <h2 id="rlq-card-name" className="rlq-card-name">{card.name}</h2>
          <p className="rlq-card-where">Act {card.act}, {card.zone}</p>
        </div>
        <p className="rlq-card-how">{cardHow(card.id)}</p>
        {choices.length ? (
          <div className="rlq-picks">
            <p className="rlq-picks-title">{choices.length > 1 ? "Pick one from each pair" : "Pick one bonus"}</p>
            {choices.map((choice, i) => (
              <div key={i} role="group" aria-label={choices.length > 1 ? `Tattoo ${i + 1}` : "Your pick"} className="rlq-pick" data-pair={choices.length > 1 || undefined}>
                {choice.options.map((option, n) => {
                  const on = picks?.[i] === n;
                  return (
                    <button key={option} type="button" className="rlq-pick-option" aria-pressed={on} onClick={() => onPick(i, on ? null : n)}>
                      <span className="rlq-pick-mark" aria-hidden />
                      {option}
                    </button>
                  );
                })}
              </div>
            ))}
            {note ? <p className="text-sm text-ink-dim" data-pick-note>{card.permanentPick ? "Permanent. " : ""}{note}</p> : null}
          </div>
        ) : null}
        {card.rewards || open === 0 ? (
          <p className="rlq-card-reward"><ReliquaryIcon icon={card.icon} size={24} /><span>{cardFace(card, picks).reward}</span></p>
        ) : null}
        <div className="rlq-card-actions">
          {lit ? (
            <button type="button" className="btn btn-quiet" onClick={onUnclaim}>Mark as not claimed</button>
          ) : (
            /* aria-disabled, not disabled: it stays readable and in the tab order until the picks are made. */
            <button type="button" className="btn btn-primary" aria-disabled={open > 0 || undefined} onClick={() => open === 0 && onClaim()}>
              {open ? (open > 1 ? `Pick ${open} bonuses to claim` : "Pick a bonus to claim") : "Claim card"}
            </button>
          )}
          <Link href={`/campaign/#${card.id}`} className="btn btn-ghost">View in checklist</Link>
        </div>
      </div>
    </Sheet>
  );
}
