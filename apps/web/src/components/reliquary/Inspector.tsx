import Link from "@/components/shared/Link";
import { cardHow, pickNote } from "@/data/reliquaryDetails";
import type { ReliquaryCardData } from "@/data/reliquary";
import { cardFace, pickedOptions } from "@/lib/reliquary";

const NTH = ["First", "Second", "Third"];

/** The selected card in words, docked under the fan: what it gives, how to get it, its bonus pick and its claim button. */
export function Inspector({
  card,
  lit,
  picks,
  onToggle,
  onPick,
}: {
  card: ReliquaryCardData;
  lit: boolean;
  picks?: readonly (number | null)[];
  onToggle: () => void;
  onPick: (choice: number, option: number | null) => void;
}) {
  const choices = card.choices ?? [];
  const note = pickNote(card.id);
  const picked = pickedOptions(card, picks).length > 0;
  return (
    // The id is the step id, so a /reliquary/#<step id> link scrolls here (HashHighlight).
    <section id={card.id} className="rlq-inspector scroll-mt-40" aria-labelledby="rlq-inspector-name" data-inspector={card.id}>
      <div className="rlq-inspector-text">
        <div className="rlq-inspector-top">
          <h3 id="rlq-inspector-name"><span className="rlq-inspector-name">{card.name}</span></h3>
          <p className="rlq-inspector-reward">{cardFace(card, picks).reward}</p>
        </div>
        <p className="text-xs text-ink-mute">
          Act {card.act} · {card.zone} · <span data-inspector-state>{lit ? "Claimed" : "Missing"}</span>
        </p>
        <p className="mt-2 text-sm leading-relaxed text-ink-dim">{cardHow(card.id)}</p>
      </div>

      {choices.length ? (
        <div className="rlq-picks">
          {choices.map((choice, i) => {
            const label = choices.length > 1 ? `${NTH[i] ?? i + 1} tattoo` : "Your pick";
            return (
              <div key={i} role="group" aria-label={label} className="rlq-pick">
                <span className="text-xs text-ink-mute" aria-hidden>{label}</span>
                <div className="rlq-pick-options">
                  {choice.options.map((option, n) => {
                    const on = picks?.[i] === n;
                    return (
                      <button key={option} type="button" className="rlq-pick-option" aria-pressed={on} onClick={() => onPick(i, on ? null : n)}>
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {note ? <p className="text-xs text-ink-mute" data-pick-note>{card.permanentPick ? "Permanent. " : ""}{note}</p> : null}
          {picked && !lit ? <p className="text-xs text-ink-mute">Counts once you claim the card.</p> : null}
        </div>
      ) : null}

      <div className="rlq-inspector-actions">
        <button type="button" className={`btn ${lit ? "" : "btn-primary"}`} onClick={onToggle}>
          {lit ? "Mark missing" : "Claim card"}
        </button>
        <Link href={`/campaign/#${card.id}`} className="btn">View in checklist</Link>
      </div>
    </section>
  );
}
