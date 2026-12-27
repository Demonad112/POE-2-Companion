/**
 * Batch 6, "1.0 sources for hidden and weak rows" (docs/plans/review-later.md): what a 1.0 source confirmed shows
 * again, what it contradicted carries the source's figure, and the rest stays hidden.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { atlasClusters } from "@/data/atlasTree";
import {
  REGEX_MAX_LENGTH,
  essenceRules,
  essences,
  patchDeltas,
  regexStrings,
  trialOfChaosModifiers,
  trialOfChaosRules,
  trialOfChaosWagers,
} from "@/data/endgameUpdate";
import { glossary } from "@/data/glossary";
import { tierBreakpoints } from "@/data/mechanicsPrimer";
import { roadmapSteps } from "@/data/roadmap";
import { atlasTrapNodes } from "@/data/trapNodes";
import { findMod } from "@/data/farm";
import { TrialOfChaosPanel } from "@/components/checklist/TrialOfChaosPanel";
import { isShown } from "@/lib/visibleRows";

const essence = (id: string) => essences.find((e) => e.id === `ess-${id}`)!;
const trap = (id: string) => atlasTrapNodes.find((t) => t.id === id)!;
const modifier = (name: string) => trialOfChaosModifiers.find((m) => m.name === name)!;
const shownText = (rows: typeof essenceRules) => rows.filter(isShown).map((r) => r.text);

describe("essences", () => {
  it("all show, with the 1.0 figures", () => {
    expect(essences.filter(isShown)).toHaveLength(8);
    expect(essence("horror").effect).toMatch(/^60% increased effect/);
    expect(essence("hysteria").effect).toContain("36 to 40% Bow Skill Damage");
    expect(essence("battle").effect).toContain("+2 Attack Skill Levels on 1H weapons and Bows, +3 on 2H weapons and Crossbows");
    expect(essence("sorcery").effect).toContain("+2 to all Spell Skill Levels on a Wand, +3 on a Staff");
    expect(essence("body").effect).not.toContain("Slam it");
  });

  it("show only the rules a source states", () => {
    const rules = shownText(essenceRules).join(" ");
    expect(shownText(essenceRules)).toHaveLength(4);
    expect(rules).toContain("Sinistral Crystallisation");
    expect(rules).not.toMatch(/always removes one of those prefixes|Vaal Orb Essence crystals/);
  });
});

describe("Trial of Chaos", () => {
  it("shows the confirmed rules, every modifier and every wager", () => {
    expect(shownText(trialOfChaosRules)).toHaveLength(5);
    expect(shownText(trialOfChaosRules).join(" ")).not.toContain("40%");
    expect(trialOfChaosModifiers.filter(isShown)).toHaveLength(11);
    expect(shownText(trialOfChaosWagers)).toHaveLength(3);
  });

  it("carries the 1.0 figures and verdicts", () => {
    expect(modifier("Reduced Resistances").detail).toContain("-15 to -55%");
    expect(modifier("Time Paradox").tier).toBe("free");
    expect(shownText(trialOfChaosWagers)[0]).not.toContain("early");
    expect(modifier("Monster Resistances").detail).not.toContain("Rakiata");
  });

  it("draws the section without an unverified label", () => {
    const html = renderToStaticMarkup(createElement(TrialOfChaosPanel));
    expect(html).toContain("Trial of Chaos");
    expect(html).not.toMatch(/unverified/i);
  });
});

describe("other rows a source settles", () => {
  it("shows the Ritual notables with the right unlock", () => {
    const row = atlasClusters.find((c) => c.id === "cluster-ritual-quest-passives")!;
    expect(isShown(row)).toBe(true);
    expect(row.description).toContain("open from the start");
    expect(row.description).not.toContain("King in the Mists →");
  });

  it("shows the Trial reward patch row (batch 7 hid the 0.5.5 Delirium row)", () => {
    expect(patchDeltas.filter(isShown).map((d) => d.id)).toContain("delta-trials-bonuses");
    expect(patchDeltas.filter(isShown).map((d) => d.id)).not.toContain("delta-delirium");
    expect(patchDeltas.find((d) => d.id === "delta-trials-bonuses")!.now).not.toContain("Exceptional");
  });

  it("restores the Recurring Nightmares and Charm sentences", () => {
    expect(roadmapSteps.find((s) => s.id === "step-chain-delirium")!.description).toContain("Recurring Nightmares");
    expect(glossary.find((g) => g.id === "g-charm")!.definition).toContain("Idol of Maxarius");
  });

  it("shows the tier table with 35% movement speed above T15", () => {
    // Batch 7 hid the T11 row, which only 0.5.x videos back.
    expect(tierBreakpoints.filter(isShown).map((t) => t.tier)).toEqual(["T1", "T6–T7", "T15"]);
    expect(tierBreakpoints.find((t) => t.tier === "T15")!.unlocks).toContain("item level 82");
  });

  it("uses the 250 character search limit", () => {
    expect(REGEX_MAX_LENGTH).toBe(250);
    expect(regexStrings.filter(isShown).map((r) => r.id)).toEqual(["rx-sustain", "rx-crossbow", "rx-boots"]);
  });

  it("backs one trap and rewords the two a guide recommends", () => {
    expect(atlasTrapNodes.filter(isShown).map((t) => t.id)).toEqual(["trap-reactive-hive-breach", "trap-gold-found"]);
    expect(trap("trap-bring-me-your-leader").problem).toContain("take it");
    expect(trap("trap-childhood-fears").problem).toContain("take it");
    expect(trap("trap-childhood-fears").problem).not.toContain("dilutes");
  });

  it("confirms the tablet rolls read on the 1.0 pages", () => {
    for (const id of ["t-magic-monsters", "t-rare-monsters", "t-monster-rarity", "t-gold", "t-experience"]) {
      expect(findMod(id)?.confidence, id).toBe("confirmed");
    }
  });
});
