/** Section F of the second 1.0 change report: 1.0 rule changes in the primer and the two new classes on /start. */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { oneZeroChanges, primerFacts } from "@/data/mechanicsPrimer";
import { START_CLASSES } from "@/data/startClasses";
import { glossary } from "@/data/glossary";

describe("1.0 rule changes", () => {
  it("have unique ids, a 1.0 source and named pages", () => {
    const ids = oneZeroChanges.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of oneZeroChanges) {
      expect(c.source.asOfPatch, c.id).toBe("1.0");
      expect(c.source.sourceDoc, c.id).toBe("guides-1.0");
      expect(c.source.note, c.id).toBeTruthy();
    }
  });

  it("carry the checked numbers", () => {
    const text = (id: string) => oneZeroChanges.find((c) => c.id === id)!.detail;
    expect(text("one-zero-poison")).toMatch(/2 to 4 seconds/);
    expect(text("one-zero-bleed")).toMatch(/30%.*8 seconds/);
    expect(text("one-zero-ignite")).toMatch(/4 to 5 seconds/);
    expect(text("one-zero-exposure")).toMatch(/-30%/);
    expect(text("one-zero-impale")).toMatch(/60 stacks to 20/);
    expect(text("one-zero-arcane-surge")).toMatch(/8 seconds/);
    expect(text("one-zero-critical-weakness")).toMatch(/10 times.*8 seconds/);
    expect(text("one-zero-spell-levels")).toMatch(/staff \+4.*wand \+3.*focus \+1/);
    expect(text("one-zero-charm-slots")).toMatch(/3 to 6/);
  });
});

describe("tablet modifier cap", () => {
  it("names the 1.0 Atlas node that adds a modifier, not the one 1.0 removed", () => {
    const tree = JSON.parse(
      readFileSync(fileURLToPath(new URL("../../../packages/data/generated/atlas-tree.json", import.meta.url)), "utf8")
    ) as { nodes: Record<string, { n: string; s?: string[] }> };
    const node = Object.values(tree.nodes).find((n) => n.s?.some((l) => /Tablets.*\+1 Maximum Modifier/.test(l)))!;
    const { detail } = primerFacts.find((f) => f.id === "primer-tablet-mods")!;
    expect(detail).toContain(node.n);
    expect(detail).not.toContain("Partial Translation");
  });
});

describe("new 1.0 classes", () => {
  it("Duelist and Shadow have a play style and their ascendancies", () => {
    const byId = Object.fromEntries(START_CLASSES.map((c) => [c.id, c]));
    expect(byId.duelist.playStyle).toBeTruthy();
    expect(byId.shadow.playStyle).toBeTruthy();
    expect(byId.duelist.ascendancies).toEqual(["Knight", "Master at Arms"]);
    expect(byId.shadow.ascendancies).toEqual(["Assassin", "Infiltrator"]);
    for (const c of START_CLASSES) if (c.playStyle) expect(c.playStyle, c.id).not.toMatch(/\d/);
  });
});

describe("Charm glossary entry", () => {
  it("states the 1.0 slot limit and the three extra-slot sources the 1.0 data shows", () => {
    const charm = glossary.find((g) => g.id === "g-charm")!;
    expect(charm.definition).toMatch(/3 to 6/);
    expect(charm.definition).toMatch(/Hunter.s Talisman, Rune of Liberation and Idol of Maxarius add 1 each/);
    expect(charm.definition).not.toMatch(/unverified/);
  });
});
