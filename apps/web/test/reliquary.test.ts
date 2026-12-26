import { closeSync, openSync, readSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { VERIFIED_REWARD_TOTALS, campaignActs, isPermanentReward } from "@/data/campaign";
import { RELIQUARY_CARDS, RELIQUARY_CARD_IDS, largeArtWidth } from "@/data/reliquary";
import { cardHow, pickNote } from "@/data/reliquaryDetails";
import { FAN_MAX_DROP, FAN_MAX_TILT, cardFace, fanLayout, litCards, pickedOptions } from "@/lib/reliquary";
import { reliquaryTotals, totalsRow } from "@/lib/reliquaryTotals";

const cards = RELIQUARY_CARDS;
const card = (id: string) => cards.find((c) => c.id === id)!;
const all = new Set(RELIQUARY_CARD_IDS);

/** Width of a lossy WebP, from its VP8 frame header. */
function webpWidth(file: string): number {
  const buf = Buffer.alloc(30);
  const fd = openSync(file, "r");
  readSync(fd, buf, 0, 30, 0);
  closeSync(fd);
  expect(buf.toString("latin1", 0, 4) + buf.toString("latin1", 8, 16)).toBe("RIFFWEBPVP8 ");
  return buf.readUInt16LE(26) & 0x3fff;
}

describe("reliquary cards", () => {
  // The cards repeat facts from the guide to stay light (see data/reliquary.ts). This is what keeps the two the same.
  it("has exactly one card per permanent reward, in play order, with the guide's own facts", () => {
    const fromGuide = campaignActs.flatMap((a) =>
      a.steps.filter(isPermanentReward).map((s) => {
        const pairs = s.choice?.options.map((o) => o.split(" or "));
        const picks = pairs?.every((p) => p.length > 1) ? pairs : s.choice && [s.choice.options];
        return {
          id: s.id,
          act: a.act,
          zone: s.zone,
          rewards: s.rewards,
          choices: picks?.map((options) => ({ options })),
          permanentPick: s.choice?.changeable === "no" || undefined,
        };
      }),
    );
    expect(fromGuide).toHaveLength(26);
    expect(cards.map(({ id, act, zone, rewards, choices, permanentPick }) => ({ id, act, zone, rewards, choices, permanentPick }))).toEqual(fromGuide);
    expect(cards.map((c) => c.no)).toEqual(Array.from({ length: 26 }, (_, i) => i + 1));
    expect(new Set(cards.map((c) => c.name)).size).toBe(26);
  });

  it("has a how-to for every card and a change-later note for every pick", () => {
    for (const c of cards) {
      expect(cardHow(c.id)).toBeTruthy();
      expect(Boolean(pickNote(c.id))).toBe(Boolean(c.choices));
    }
  });

  it.each(RELIQUARY_CARD_IDS)("%s has its picture in both widths", (id) => {
    const file = (w: number) => join(__dirname, `../public/images/reliquary/${id}-${w}.webp`);
    expect(webpWidth(file(240))).toBe(240);
    expect(webpWidth(file(640))).toBe(largeArtWidth(id));
  });

  it("has five cards with a pick, and one pick per tattoo", () => {
    expect(cards.filter((c) => c.choices).map((c) => [c.name, c.choices!.map((g) => g.options.length)])).toEqual([
      ["Relic Altar", [2]],
      ["Servi's Venom", [3]],
      ["Three Tattoos", [2, 2, 2]],
      ["Shark Fin", [2]],
      ["Goddess of Justice", [2]],
    ]);
  });

  it("prints the reward, then the pick once there is one", () => {
    expect(cardFace(card("campaign-a1-crowbell"))).toEqual({ stat: "+2", reward: "+2 weapon set points" });
    expect(cardFace(card("campaign-a5-cisterns"))).toEqual({ stat: "+5%", reward: "+5% maximum Life" });
    const servi = card("campaign-a3-venom-crypts");
    expect(cardFace(servi)).toEqual({ stat: "Pick 1", reward: "Choose a bonus" });
    expect(cardFace(servi, [1])).toEqual({ stat: "+30%", reward: "+30% Elemental Ailment Threshold" });
    const altar = card("campaign-a2-charm-altar");
    expect(cardFace(altar)).toEqual({ stat: "+1", reward: "+1 Charm Slot, choose a bonus" });
    expect(cardFace(altar, [0]).reward).toBe("+1 Charm Slot, +30% Charm Charges gained");
    const tattoos = card("campaign-a4-tattoos");
    expect(cardFace(tattoos)).toEqual({ stat: "Pick 3", reward: "Choose 3 bonuses" });
    expect(cardFace(tattoos, [0, null, 1])).toEqual({ stat: "2/3", reward: "+5 Dex, +5% Fire" });
    expect(cardFace(card("campaign-a4-kaimana"), [0])).toEqual({ stat: "Kaom", reward: "Kaom's Lesson" });
  });

  it("ignores a saved pick that no longer exists", () => {
    const servi = card("campaign-a3-venom-crypts");
    expect(pickedOptions(servi, [9])).toEqual([]);
    expect(cardFace(servi, [9])).toEqual(cardFace(servi));
  });

  it("deals lit cards in tick order", () => {
    expect(litCards(new Set(["campaign-a6-doryani", "route", "campaign-a1-beira"])).map((c) => c.name)).toEqual(["Doryani", "Beira"]);
  });
});

describe("reliquary totals", () => {
  it("matches the guide's own totals with every card lit", () => {
    const v = VERIFIED_REWARD_TOTALS;
    const t = reliquaryTotals(all, {});
    expect(t).toEqual({
      lit: 26,
      total: 26,
      points: v.passivePoints,
      spirit: v.spirit,
      life: v.life,
      lifePercent: v.lifePercent,
      manaPercent: v.manaPercent,
      charmSlots: v.charmSlots,
      resistance: v.resistance,
      picks: [],
    });
    expect(totalsRow(t).map((r) => `${r.label} ${r.value}`)).toEqual(["Points +24", "Spirit +100", "Life +20, +5%", "Resistances +10% each"]);
  });

  it("counts lit cards only and keeps picks out of the numbers", () => {
    const id = "campaign-a4-tattoos";
    const t = reliquaryTotals(new Set([id, "campaign-a1-beira", "route"]), { [id]: [1, 1, 1], "campaign-a3-venom-crypts": [0] });
    expect(t.lit).toBe(2);
    expect(t.resistance).toEqual({ cold: 10, lightning: 0, fire: 0 });
    expect(t.picks).toEqual([{ id, name: "Three Tattoos", text: "+5% Lightning Resistance, +5% Cold Resistance, +5% Fire Resistance" }]);
  });

  it("writes resistances per element, never as a sum", () => {
    const res = (...ids: string[]) => totalsRow(reliquaryTotals(new Set(ids), {}))[3]!.value;
    expect(res()).toBe("0");
    expect(res("campaign-a1-beira")).toBe("Cold +10%");
    expect(res("campaign-a1-beira", "campaign-a3-blackjaw")).toBe("Cold, Fire +10%");
  });
});

describe("fan geometry", () => {
  it("handles no card and one card", () => {
    expect(fanLayout(0)).toEqual([]);
    expect(fanLayout(1)).toEqual([{ rot: 0, drop: 0 }]);
  });

  it.each([2, 3, 4, 5, 7, 8, 13, 26])("%i cards make an even, symmetric, capped arc", (n) => {
    const fan = fanLayout(n);
    expect(fan).toHaveLength(n);
    fan.forEach((c, i) => {
      const mirror = fan[n - 1 - i]!;
      expect(c.rot).toBeCloseTo(-mirror.rot);
      expect(c.drop).toBeCloseTo(mirror.drop);
      expect(Math.abs(c.rot)).toBeLessThanOrEqual(FAN_MAX_TILT);
      expect(c.drop).toBeLessThanOrEqual(FAN_MAX_DROP);
      if (i > 0) expect(c.rot).toBeGreaterThan(fan[i - 1]!.rot);
    });
  });

  it("keeps the mockup's 3.4 degree step for a hand of 7", () => {
    const fan = fanLayout(7);
    expect(fan[4]!.rot - fan[3]!.rot).toBeCloseTo(3.4);
  });
});
