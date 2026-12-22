/** Home's session timer. Times are the player's own: nothing is estimated until a step has been timed. */
export interface Tonight {
  budget: number;
  /** Epoch ms when the session and the current step began; null while no session runs. */
  startedAt: number | null;
  stepStartedAt: number | null;
  /** The step being timed: a sample counts only if this is still the step ticked. */
  stepId: string | null;
  /** Minutes taken by the last few steps ticked from the card. */
  samples: number[];
}

export const BUDGETS = [20, 45, 90] as const;
export const EMPTY_TONIGHT: Tonight = { budget: 45, startedAt: null, stepStartedAt: null, stepId: null, samples: [] };

const MIN = 60_000;
const KEEP = 10;
/** A session still "running" this long after its end was walked away from. */
const GRACE_MIN = 60;

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isTime = (v: unknown) => v === null || isNum(v);

export function acceptTonight(v: unknown): boolean {
  if (!v || typeof v !== "object") return false;
  const t = v as Partial<Tonight>;
  return isNum(t.budget) && isTime(t.startedAt) && isTime(t.stepStartedAt) && (t.stepId === null || typeof t.stepId === "string") && Array.isArray(t.samples) && t.samples.every(isNum);
}

export function paceMinutes(samples: readonly number[]): number | null {
  return samples.length ? samples.reduce((a, b) => a + b, 0) / samples.length : null;
}

/** `minutes` is the time available: what is left of a running session, or the whole length before one starts. */
export function stepsThatFit(minutes: number, samples: readonly number[]): number | null {
  const pace = paceMinutes(samples);
  return pace === null ? null : Math.floor(minutes / pace);
}

/** A tick within a minute is catching up the checklist, not a step played. */
export function withSample(samples: readonly number[], ms: number): number[] {
  return ms < MIN ? [...samples] : [...samples, ms / MIN].slice(-KEEP);
}

export function secondsLeft(budget: number, startedAt: number, now: number): number {
  return Math.max(0, Math.round((budget * MIN - (now - startedAt)) / 1000));
}

export function sessionOver(budget: number, startedAt: number, now: number): boolean {
  return now - startedAt > (budget + GRACE_MIN) * MIN;
}

export function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
