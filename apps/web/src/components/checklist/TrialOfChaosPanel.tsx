import {
  trialOfChaosModifiers,
  trialOfChaosRules,
  trialOfChaosWagers,
} from "@/data/endgameUpdate";
import { Accordion } from "@/components/shared/Accordion";

/** The modifier and wager lists still rest on the 0.5.5 spec alone, so each heading says so. */
const unverified = <span className="font-normal normal-case tracking-normal text-ink-mute">0.5.5, unverified</span>;

export function TrialOfChaosPanel() {
  const free = trialOfChaosModifiers.filter((m) => m.tier === "free");
  const avoid = trialOfChaosModifiers.filter((m) => m.tier === "avoid");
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
          {trialOfChaosRules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-mute">Take: free or buffs loot {unverified}</h3>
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
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-danger">Avoid: run-killers {unverified}</h3>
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
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-mute">Wagers {unverified}</h3>
          <ul className="list-disc space-y-1 pl-5 text-ink-dim">
            {trialOfChaosWagers.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-ink-mute">
          Leaving and resuming, rewards and the 30-room chain: TimeSaver (Dec 18, 2026) and ConquestCapped (Dec 12,
          2026). Modifiers, wagers and lines marked unverified come from the 0.5.5 update spec.
        </p>
      </div>
    </Accordion>
  );
}
