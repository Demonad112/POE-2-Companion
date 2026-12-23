import {
  trialOfChaosModifiers,
  trialOfChaosRules,
  trialOfChaosWagers,
} from "@/data/endgameUpdate";
import { Accordion } from "@/components/shared/Accordion";
import { isShown } from "@/lib/visibleRows";

export function TrialOfChaosPanel() {
  const modifiers = trialOfChaosModifiers.filter(isShown);
  const free = modifiers.filter((m) => m.tier === "free");
  const avoid = modifiers.filter((m) => m.tier === "avoid");
  return (
    <Accordion
      id="trial-of-chaos"
      title="Trial of Chaos"
      summary="Pause and resume, 30 rooms on one Ultimatum, which modifiers to take and which wagers."
      badge={
        <span className="border border-accent-line px-1.5 py-0.5 text-[length:var(--fs-11)] text-accent">
          Rules checked on 1.0
        </span>
      }
    >
      <div className="flex flex-col gap-4 text-sm">
        <ul className="list-disc space-y-1 pl-5 text-ink-dim">
          {trialOfChaosRules.filter(isShown).map((r) => (
            <li key={r.text}>{r.text}</li>
          ))}
        </ul>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-mute">Take: free or buffs loot</h3>
            <ul className="space-y-1">
              {free.map((m) => (
                <li key={m.name}>
                  <span className="font-medium text-ink">{m.name}</span>{" "}
                  <span className="text-ink-mute">{m.detail}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-danger">Avoid: run-killers</h3>
            <ul className="space-y-1">
              {avoid.map((m) => (
                <li key={m.name}>
                  <span className="font-medium text-ink">{m.name}</span>{" "}
                  <span className="text-ink-mute">{m.detail}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-mute">Wagers</h3>
          <ul className="list-disc space-y-1 pl-5 text-ink-dim">
            {trialOfChaosWagers.filter(isShown).map((w) => (
              <li key={w.text}>{w.text}</li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-ink-mute">
          Rules: TimeSaver (Dec 18, 2026), ConquestCapped (Dec 12), Maxroll (Dec 14) and Ninth Sky (Dec 17). Modifier and
          wager effects: PoE2DB, read Dec 23; take or avoid: ConquestCapped’s modifier guide (Dec 12).
        </p>
      </div>
    </Accordion>
  );
}
