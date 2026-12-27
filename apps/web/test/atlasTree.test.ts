/**
 * Every node the guide points at on the Atlas map must exist in the tree data.
 * A renamed or mistyped node would otherwise leave a "Map" button that finds
 * nothing.
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { atlasClusters, memoryForks } from "@/data/atlasTree";
import { atlasTrapNodes } from "@/data/trapNodes";

const tree = JSON.parse(
  readFileSync(fileURLToPath(new URL("../../../packages/data/generated/atlas-tree.json", import.meta.url)), "utf8")
) as {
  nodeCount: number;
  edgeCount: number;
  extent: { minX: number; maxX: number; minY: number; maxY: number };
  nodes: Record<string, { x: number; y: number; n: string; s?: string[] }>;
  byName: Record<string, number[]>;
  patches?: { node: number; patch: string; source: string }[];
};

describe("atlas-tree.json", () => {
  it("is the 1.0 tree, linked", () => {
    expect(tree.nodeCount).toBeGreaterThanOrEqual(250);
    expect(tree.edgeCount).toBeGreaterThanOrEqual(300);
    expect(tree.byName["Royal Lenience"]).toBeDefined();
  });

  it("has Desert Adept's 1.0.0c effect (official patch applied over the 1.0 snapshot)", () => {
    const s = tree.nodes["53605"].s ?? [];
    expect(tree.nodes["53605"].n).toBe("Desert Adept");
    expect(s).toContain("Rare Monsters in Desert Areas have a 20% increased chance of Monster Modifiers");
    expect(s.join(" ")).not.toMatch(/doubled Effectiveness|Toughness/);
    expect(tree.patches).toContainEqual(expect.objectContaining({ node: 53605, patch: "1.0.0c" }));
  });

  it("has the 1.0.1 Armaments of Evil and On the Wind options (official patch applied over the 1.0 snapshot)", () => {
    const armaments = (tree.nodes["59874"].s ?? []).join(" ");
    expect(tree.nodes["59874"].n).toBe("Armaments of Evil");
    expect(armaments).toMatch(/Select one effect/);
    expect(armaments).toContain("1 Desecrated Modifier, a 10% chance of 2 Desecrated Modifiers, or maximum sockets");
    expect(armaments).not.toMatch(/have a Desecrated Modifier/);
    const wind = tree.nodes["45795"].s ?? [];
    expect(tree.nodes["45795"].n).toBe("On the Wind");
    expect(wind[0]).toBe("Select between faster, stable or trapped Azmeri Spirits");
    expect(wind.join(" ")).toMatch(/trapped in brambles/);
    for (const node of [59874, 45795]) expect(tree.patches).toContainEqual(expect.objectContaining({ node, patch: "1.0.1" }));
  });

  it("places every node inside its extent", () => {
    const { minX, maxX, minY, maxY } = tree.extent;
    for (const n of Object.values(tree.nodes)) {
      expect(n.x).toBeGreaterThanOrEqual(minX);
      expect(n.x).toBeLessThanOrEqual(maxX);
      expect(n.y).toBeGreaterThanOrEqual(minY);
      expect(n.y).toBeLessThanOrEqual(maxY);
    }
  });
});

describe("guide → tree node names", () => {
  const entries = [
    ...atlasClusters.map((c) => ({ id: c.id, names: c.treeNodes ?? [] })),
    ...memoryForks.map((f) => ({ id: f.id, names: f.treeNodes ?? [] })),
    ...atlasTrapNodes.map((t) => ({ id: t.id, names: t.treeNodes ?? [] })),
  ];

  it("names only nodes that exist in the tree", () => {
    const missing = entries.flatMap((e) => e.names.filter((n) => !tree.byName[n]).map((n) => `${e.id}: ${n}`));
    expect(missing).toEqual([]);
  });

  it("maps every named trap node", () => {
    const named = atlasTrapNodes.filter((t) => t.treeNodes?.length);
    expect(named.length).toBe(atlasTrapNodes.length - 1);
    for (const t of named) expect(t.treeNodes).toContain(t.node);
  });

  it("maps every memory fork", () => {
    for (const f of memoryForks) expect(f.treeNodes?.length).toBeGreaterThan(0);
  });
});
