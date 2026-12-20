import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { activeSkillSet, readPobSnapshotFromCode } from "@poe2/core";
import { describe, expect, it } from "vitest";
import { BUILDS, NO_FILTERS, canAnalyzeBuild, filterBuilds, filtersFromQuery, type BuildRecord } from "@/data/starterBuilds";
import { getPrefs, parsePersisted } from "@/lib/storage";

const snapshots = {
  "shadow-fire-trap-22": "QAHbeipJUr",
  "lich-essence-drain-96": "eSxoQxveYs",
  "lich-despair-96": "bQavefzEUo",
  "oracle-detonate-dead-90": "ekmlh9E7K0",
  "smith-of-kitava-shield-wall-99": "pFdvfbhsS5",
} as const;

describe("build catalog", () => {
  it("links unique guides with direct creator attribution and a dated patch review", () => {
    expect(new Set(BUILDS.map((build) => build.id)).size).toBe(BUILDS.length);
    for (const build of BUILDS) {
      expect(build.patch).toBe("1.0");
      if (build.kind !== "guide") continue;
      const url = new URL(build.href);
      expect(url.origin).toBe("https://mobalytics.gg");
      expect(url.pathname).toMatch(/^\/poe-2\/builds\/[^/]+$/);
      expect(build.creator).toBeTruthy();
      expect(build.updatedOn).toMatch(/^2026-12-\d\d$/);
      expect(build).not.toHaveProperty("pobCode");
    }
  });

  it("keeps the five saved snapshot IDs, links and PoB identities", async () => {
    const examples = BUILDS.filter((build) => build.kind === "snapshot");
    expect(examples.map((build) => build.id).sort()).toEqual(Object.keys(snapshots).sort());
    const dir = resolve(__dirname, "../../../packages/core/test/pob2/poe2db-1-0");
    for (const build of examples) {
      const slug = snapshots[build.id as keyof typeof snapshots];
      expect(build.href).toBe(`https://poe2db.tw/pob/${slug}`);
      const code = readFileSync(resolve(dir, `${build.id}.code.txt`), "utf8").trim();
      const snapshot = await readPobSnapshotFromCode(code);
      expect(snapshot.build.level).toBe(build.level);
      expect(snapshot.build.className).toBe(build.className);
      expect(snapshot.build.ascendClassName ?? "None").toBe(build.ascendancy ?? "None");
      const mainGroup = activeSkillSet(snapshot)?.groups[(snapshot.build.mainSocketGroup ?? 0) - 1];
      expect(mainGroup?.gems.some((gem) => gem.enabled && gem.nameSpec === build.name)).toBe(true);
      expect([...new Set(snapshot.tree.specs.map((tree) => tree.treeVersion))]).toEqual(["1_0"]);
      expect(build.stage).toBe(build.level === 22 ? "leveling" : "endgame");
    }
  });

  it("enables Analyze in Character only for snapshots whose shipped code was checked against the card", async () => {
    const dir = resolve(__dirname, "../../../packages/core/test/pob2/poe2db-1-0");
    const eligible = BUILDS.filter(canAnalyzeBuild);
    expect(eligible.map((build) => build.id).sort()).toEqual(Object.keys(snapshots).sort());
    expect(BUILDS.filter((build) => build.kind === "guide").some(canAnalyzeBuild)).toBe(false);
    for (const build of eligible) {
      const shipped = readFileSync(resolve(__dirname, "../public", `.${build.pob.codePath}`), "utf8");
      expect(shipped).toBe(readFileSync(resolve(dir, `${build.id}.code.txt`), "utf8"));
      const snapshot = await readPobSnapshotFromCode(shipped.trim());
      expect(snapshot.build.level).toBe(build.pob.decodedLevel);
      expect(build.pob.checkedOn).toMatch(/^\d{4}-\d\d-\d\d$/);
      expect(build.pob.publishedBy).toBeTruthy();
    }
  });

  it("keeps a build link-only when any provenance field disagrees with the card", () => {
    const base = BUILDS.find((build) => build.id === "lich-despair-96")!;
    if (base.kind !== "snapshot" || !base.pob) throw new Error("fixture");
    const variants: BuildRecord[] = [
      { ...base, pob: undefined },
      { ...base, pob: { ...base.pob, decodedLevel: 95 } },
      { ...base, pob: { ...base.pob, sourceUrl: "https://poe2db.tw/pob/other" } },
      { ...base, pob: { ...base.pob, codePath: "/examples/lich-essence-drain-96.code.txt" } },
      { ...base, pob: { ...base.pob, status: "link-only" as "verified" } },
    ];
    for (const build of variants) expect(canAnalyzeBuild(build)).toBe(false);
    expect(canAnalyzeBuild(base)).toBe(true);
  });

  it("combines stage and class filters while keeping geared examples out of starter links", () => {
    expect(filterBuilds(BUILDS, NO_FILTERS)).toHaveLength(BUILDS.length);
    const starters = filterBuilds(BUILDS, { ...NO_FILTERS, leagueStart: true });
    expect(starters).toHaveLength(5);
    expect(starters.every((build) => build.kind === "guide" && build.stage === "starter")).toBe(true);
    expect(filterBuilds(BUILDS, { ...NO_FILTERS, difficulty: "easy" }).map((build) => build.id)).toContain("lich-essence-drain-96");
    expect(filterBuilds(BUILDS, { ...NO_FILTERS, difficulty: "easy", leagueStart: true })).toEqual([]);
    expect(filterBuilds(BUILDS, { ...NO_FILTERS, className: "Witch", stage: "endgame" })).toHaveLength(2);
    expect(filterBuilds(BUILDS, { ...NO_FILTERS, stage: "bis" })).toEqual([]);
  });

  it("reads the Start and older easy-starter query URLs", () => {
    expect(filtersFromQuery("?leaguestart=1&style=bogus")).toEqual({ ...NO_FILTERS, leagueStart: true });
    expect(filtersFromQuery("?difficulty=easy&leaguestart=1")).toEqual({ ...NO_FILTERS, difficulty: "easy", leagueStart: true });
    expect(filtersFromQuery("?stage=endgame&class=Witch")).toEqual({ ...NO_FILTERS, stage: "endgame", className: "Witch" });
  });

  it("persists chosenBuildId and defaults to null", () => {
    expect(getPrefs(parsePersisted(null)).chosenBuildId).toBeNull();
    const saved = parsePersisted(JSON.stringify({ version: 1, prefs: { chosenBuildId: "lich-essence-drain-96" } }));
    expect(BUILDS.find((build) => build.id === getPrefs(saved).chosenBuildId)?.stage).toBe("endgame");
  });
});
