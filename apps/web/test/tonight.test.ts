import { describe, expect, it } from "vitest";
import { acceptTonight, clock, paceMinutes, secondsLeft, sessionOver, stepsThatFit, withSample, EMPTY_TONIGHT } from "@/lib/tonight";

const MIN = 60_000;

describe("tonight session", () => {
  it("has no pace and no estimate until a step has been timed", () => {
    expect(paceMinutes([])).toBeNull();
    expect(stepsThatFit(45, [])).toBeNull();
  });

  it("fits steps at the player's own average", () => {
    expect(paceMinutes([10, 20])).toBe(15);
    expect(stepsThatFit(45, [10, 20])).toBe(3);
    expect(stepsThatFit(20, [30])).toBe(0);
    // 14 of 20 minutes left at 6 minutes a step
    expect(stepsThatFit(secondsLeft(20, 0, 6 * MIN) / 60, [6])).toBe(2);
  });

  it("ignores ticks under a minute and keeps the last ten samples", () => {
    expect(withSample([5], 0.5 * MIN)).toEqual([5]);
    const ten = Array.from({ length: 10 }, (_, i) => i + 1);
    expect(withSample(ten, 12 * MIN)).toEqual([...ten.slice(1), 12]);
  });

  it("counts down from the start time and never below zero", () => {
    expect(secondsLeft(20, 0, 5 * MIN)).toBe(15 * 60);
    expect(secondsLeft(20, 0, 30 * MIN)).toBe(0);
    expect(clock(15 * 60 + 5)).toBe("15:05");
  });

  it("drops a session left running an hour past its end", () => {
    expect(sessionOver(20, 0, 79 * MIN)).toBe(false);
    expect(sessionOver(20, 0, 81 * MIN)).toBe(true);
  });

  it("rejects a saved value of the wrong shape", () => {
    expect(acceptTonight(EMPTY_TONIGHT)).toBe(true);
    expect(acceptTonight({ budget: 45, samples: "no" })).toBe(false);
    expect(acceptTonight(null)).toBe(false);
  });
});
