"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/shared/controls";
import { useChecklistActions } from "@/hooks/useChecklistActions";
import { createLocalStore, useLocalStore } from "@/lib/localStore";
import { BUDGETS, EMPTY_TONIGHT, acceptTonight, clock, secondsLeft, sessionOver, stepsThatFit, withSample, type Tonight } from "@/lib/tonight";

const store = createLocalStore<Tonight>("poe2-tonight:v1", EMPTY_TONIGHT, acceptTonight);

/**
 * Home's session card: pick how long you have, and it counts down beside the next unticked checklist step. "Done"
 * ticks that step on the real checklist and times it. Only ids and titles come in, as in HomeProgress.
 */
export function TonightCard({ steps }: { steps: { id: string; title: string }[] }) {
  const { completedStepIds, toggleStep } = useChecklistActions();
  const saved = useLocalStore(store);
  const [now, setNow] = useState(0);
  const { budget, startedAt, stepStartedAt, stepId, samples } = saved;

  useEffect(() => {
    if (startedAt === null) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const every = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
    };
  }, [startedAt]);

  const running = startedAt !== null && !(now > 0 && sessionOver(budget, startedAt, now));
  // `now` lags a new start by one tick; never let that read as more time than the budget.
  const left = running ? secondsLeft(budget, startedAt, Math.max(now, startedAt)) : budget * 60;
  const next = steps.find((s) => !completedStepIds.includes(s.id));
  const fit = running && left === 0 ? null : stepsThatFit(left / 60, samples);

  const start = () => {
    const at = Date.now();
    setNow(at);
    store.set((p) => ({ ...p, startedAt: at, stepStartedAt: at, stepId: next?.id ?? null }));
  };
  const stop = () => store.set((p) => ({ ...p, startedAt: null, stepStartedAt: null, stepId: null }));
  const done = () => {
    if (!next) return;
    const at = Date.now();
    const after = steps.find((s) => s.id !== next.id && !completedStepIds.includes(s.id));
    store.set((p) => ({
      ...p,
      stepStartedAt: at,
      stepId: after?.id ?? null,
      // A step ticked elsewhere mid-session would fold its time into this one, so only the timed step counts.
      samples: stepStartedAt === null || stepId !== next.id ? p.samples : withSample(p.samples, at - stepStartedAt),
    }));
    toggleStep(next.id);
  };

  return (
    <section className="tonight card" data-surface="data" data-testid="home-tonight" aria-labelledby="tonight-title">
      <div className="tonight-head">
        <h2 id="tonight-title" className="h3">
          Tonight
        </h2>
        <span className="tonight-clock" role="timer" aria-label="Time left">
          {clock(left)}
        </span>
      </div>

      <div className="tonight-row" role="group" aria-label="Session length">
        {BUDGETS.map((m) => (
          <Button
            key={m}
            variant={m === budget ? "secondary" : "quiet"}
            aria-pressed={m === budget}
            disabled={running}
            onClick={() => store.set((p) => ({ ...p, budget: m, startedAt: null, stepStartedAt: null, stepId: null }))}
          >
            {m} min
          </Button>
        ))}
      </div>

      {next ? (
        <p className="tonight-step">
          <Link href={`/checklist#${next.id}`}>{next.title}</Link>
        </p>
      ) : (
        <p className="tonight-step">Checklist complete</p>
      )}

      {fit === null ? null : (
        <p className="tonight-note">
          ≈ est. {fit} {fit === 1 ? "step fits" : "steps fit"}{running ? " in the time left" : ""}, at your pace over {samples.length} timed
        </p>
      )}
      {running && left === 0 ? <p className="tonight-note">Time is up.</p> : null}

      <div className="tonight-row">
        {running ? (
          <>
            {next ? <Button onClick={done}>Done, next step</Button> : null}
            <Button variant="ghost" onClick={stop}>
              End session
            </Button>
          </>
        ) : (
          <Button onClick={start}>Start session</Button>
        )}
      </div>
    </section>
  );
}
