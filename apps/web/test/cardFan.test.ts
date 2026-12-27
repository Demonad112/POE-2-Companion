import { describe, expect, it } from "vitest";
import { dealHidden, dealPoses, dealRange, dealRest, handParting, handPoses, handStepAt, type FanMoment } from "@/lib/cardFan";

const phone = { width: 390, card: 124 };
const desktop = { width: 1180, card: 146 };
const top = { width: 334, card: 84 };
const rest: FanMoment = { at: 0, raised: 0, spread: 1, middle: 0, speed: 0 };

describe("the hand", () => {
  it.each([1, 2, 5, 16, 26])("keeps all %i cards inside the fan, raised or not", (n) => {
    for (const raised of [0, 1]) {
      for (let at = 0; at < n; at++) {
        for (const p of handPoses(n, phone, { ...rest, at, raised })) {
          expect(p.x).toBeGreaterThanOrEqual(0);
          expect(p.x + phone.card).toBeLessThanOrEqual(phone.width);
        }
      }
    }
  });

  it.each([[2, phone], [7, phone], [16, phone], [26, phone], [16, desktop]] as const)("with %i cards, a finger on the raised card stays on that card", (n, box) => {
    const width = Math.min(box.width - box.card - 8, (n - 1) * box.card * 0.62);
    const part = handParting(n, box);
    for (let i = 0; i < n; i++) {
      // Where the card's foot is while it is raised: the lift moves it along its tilt, not across the fan.
      const px = (box.width - width) / 2 + ((i + part) / (n - 1 + 2 * part)) * width;
      expect(Math.round(handStepAt(px, n, box))).toBe(i);
    }
    expect(handStepAt(-50, n, box)).toBe(0);
    expect(handStepAt(9999, n, box)).toBe(n - 1);
  });

  it("raises one card well clear of the rest and parts its neighbours", () => {
    const flat = handPoses(16, phone, rest);
    const up = handPoses(16, phone, { ...rest, at: 7, raised: 1 });
    expect(flat[7]!.y - up[7]!.y).toBeGreaterThan(80);
    expect(Math.abs(up[3]!.y - flat[3]!.y)).toBeLessThan(5);
    expect(up[8]!.x - up[7]!.x).toBeGreaterThan(2 * (flat[8]!.x - flat[7]!.x));
  });

  it("leaves no hole around a raised card when there is room to spread out", () => {
    const up = handPoses(16, desktop, { ...rest, at: 7, raised: 1 });
    for (let i = 1; i < 16; i++) expect(up[i]!.x - up[i - 1]!.x).toBeLessThan(desktop.card);
  });

  it("closes to one deck", () => {
    expect(new Set(handPoses(16, phone, { ...rest, spread: 0 }).map((p) => p.x)).size).toBe(1);
  });
});

describe("the top fan", () => {
  it("rests on the newest six and counts the others", () => {
    const { from, to } = dealRange(16);
    expect([from, to]).toEqual([2.5, 12.5]);
    expect(dealHidden(to, 16)).toEqual({ older: 10, newer: 0 });
    expect(dealHidden(from, 16)).toEqual({ older: 0, newer: 10 });
    const shown = dealPoses(16, top, { ...rest, middle: to }).slice(10);
    expect(shown).toHaveLength(6);
    for (const p of shown) {
      expect(p.opacity).toBe(1);
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x + top.card).toBeLessThanOrEqual(top.width);
    }
  });

  it("hides every card past the right edge, so none covers the last one", () => {
    for (const p of dealPoses(16, top, { ...rest, middle: 2.5 }).slice(6)) expect(p.opacity).toBe(0);
  });

  it("settles between two cards, never past either end", () => {
    expect(dealRest(6.9, 16)).toBe(6.5);
    expect(dealRest(-3, 16)).toBe(2.5);
    expect(dealRest(40, 16)).toBe(12.5);
    expect(dealRest(5, 3)).toBe(1);
    expect(dealHidden(1, 3)).toEqual({ older: 0, newer: 0 });
  });
});
