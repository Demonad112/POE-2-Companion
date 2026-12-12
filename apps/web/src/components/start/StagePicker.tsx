"use client";

import Link from "next/link";
import { usePrefs } from "@/hooks/usePrefs";
import { STAGES, stageTitle } from "@/lib/stages";

/** "Where are you right now?": four cards, saved as the `playerStage` pref. Collapses to one line once chosen. Lives on /start; Home shows only the summary. */
export function StagePicker({ summaryOnly = false }: { summaryOnly?: boolean } = {}) {
  const { playerStage, setPlayerStage } = usePrefs();

  // Home shows only the saved choice; picking happens on /start, so the first screen stays the title and the tools.
  if (summaryOnly) {
    if (!playerStage) return null;
    return (
      <p className="card flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm" data-testid="stage-summary">
        <span className="text-ink-dim">You&apos;re in:</span>
        <strong className="text-ink">{stageTitle(playerStage)}</strong>
        <Link href="/start/#stage" className="text-accent underline underline-offset-2 hover:text-ink">
          change
        </Link>
      </p>
    );
  }

  if (playerStage) {
    return (
      <p className="card flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm" data-testid="stage-summary">
        <span className="text-ink-dim">You&apos;re in:</span>
        <strong className="text-ink">{stageTitle(playerStage)}</strong>
        <button type="button" className="text-accent underline underline-offset-2 hover:text-ink" onClick={() => setPlayerStage(null)}>
          change
        </button>
      </p>
    );
  }

  return (
    <section id="stage" aria-labelledby="stage-heading" className="flex flex-col gap-3">
      <h2 id="stage-heading" className="text-2xl text-ink">Where are you right now?</h2>
      <ul className="grid grid-cols-1 gap-3 min-[560px]:grid-cols-2 lg:grid-cols-4">
        {STAGES.map((s) => (
          <li key={s.id} className="flex">
            {s.goto ? (
              <Link
                href={s.goto}
                onClick={() => setPlayerStage(s.id)}
                className="card flex w-full flex-col gap-1 p-4 hover:border-accent"
              >
                <span className="font-semibold text-ink">{s.title}</span>
                <span className="text-sm text-ink-dim">{s.blurb}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setPlayerStage(s.id)}
                className="card flex w-full flex-col gap-1 p-4 text-left hover:border-accent"
              >
                <span className="font-semibold text-ink">{s.title}</span>
                <span className="text-sm text-ink-dim">{s.blurb}</span>
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
