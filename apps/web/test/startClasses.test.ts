/** The Start page names every ascendancy the shipped 1.0 tree gives a class, and none that belongs to another class. */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { START_CLASSES } from "@/data/startClasses";

const tree = JSON.parse(
  readFileSync(fileURLToPath(new URL("../../../packages/data/generated/passive-tree.json", import.meta.url)), "utf8")
) as { classes: { name: string; ascendancies: string[] }[] };

const allNames = tree.classes.flatMap((c) => c.ascendancies);

/** Ascendancies named in a line. Longest name first, and each match is cut out, because "Lich" is inside "Abyssal Lich". */
function named(line: string): string[] {
  let rest = line;
  const found: string[] = [];
  for (const name of [...allNames].sort((a, b) => b.length - a.length)) {
    if (!rest.includes(name)) continue;
    found.push(name);
    rest = rest.replaceAll(name, "");
  }
  return found.sort();
}

describe("Start page classes", () => {
  it("lists the same classes as the passive tree", () => {
    expect(START_CLASSES.map((c) => c.name).sort()).toEqual(tree.classes.map((c) => c.name).sort());
  });

  it.each(tree.classes.map((c) => [c.name, [...c.ascendancies].sort()] as const))(
    "%s names all of its own ascendancies and nobody else's",
    (name, own) => {
      const row = START_CLASSES.find((c) => c.name === name)!;
      expect(named(row.ascendancyRanks ?? "")).toEqual(own);
    }
  );
});
