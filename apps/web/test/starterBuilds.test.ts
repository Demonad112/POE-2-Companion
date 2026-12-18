import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { NO_FILTERS, RANK_SOURCES, STARTER_BUILDS, filterBuilds, filtersFromQuery } from "@/data/starterBuilds";
import { getPrefs, parsePersisted } from "@/lib/storage";

describe("starter builds (F6)", () => {
  it("has unique ids and every row carries a source with asOfPatch and a verification state", () => {
    expect(new Set(STARTER_BUILDS.map((b) => b.id)).size).toBe(STARTER_BUILDS.length);
    for (const b of STARTER_BUILDS) {
      expect(b.source.asOfPatch).toBeTruthy();
      expect(b.source.verified).toBeTruthy();
      expect(b.source.asOfPatch).toBe("1.0");
    }
  });
  it("F13: is the owner's five 1.0 codes in rank order, each with its code file and poe2db page", () => {
    expect(STARTER_BUILDS.map((b) => b.rank)).toEqual(STARTER_BUILDS.map((_, i) => i + 1));
    const dir = resolve(__dirname, "../../../packages/core/test/pob2/poe2db-1-0");
    for (const b of STARTER_BUILDS) {
      expect(existsSync(resolve(dir, `${b.id}.code.txt`)), b.id).toBe(true);
      expect(b.pobUrl).toMatch(/^https:\/\/poe2db\.tw\/pob\//);
    }
    expect(RANK_SOURCES.length).toBeGreaterThanOrEqual(3);
    for (const s of RANK_SOURCES) expect(s.date).toMatch(/^2026-12-\d\d$/);
  });
  it("combines filters with AND", () => {
    const all = filterBuilds(STARTER_BUILDS, NO_FILTERS);
    expect(all).toHaveLength(STARTER_BUILDS.length);
    const easyStart = filterBuilds(STARTER_BUILDS, { ...NO_FILTERS, difficulty: "easy", leagueStart: true });
    expect(easyStart.length).toBeGreaterThan(0);
    expect(easyStart.every((b) => b.difficulty === "easy" && b.leagueStart)).toBe(true);
    expect(filterBuilds(STARTER_BUILDS, { ...NO_FILTERS, difficulty: "hard" })).toEqual([]);
  });
  it("reads /start's query string and ignores junk", () => {
    expect(filtersFromQuery("?difficulty=easy&leaguestart=1&style=bogus")).toEqual({
      ...NO_FILTERS, difficulty: "easy", leagueStart: true,
    });
  });
  it("persists chosenBuildId and defaults to null", () => {
    expect(getPrefs(parsePersisted(null)).chosenBuildId).toBeNull();
    const s = parsePersisted(JSON.stringify({ version: 1, prefs: { chosenBuildId: "x" } }));
    expect(getPrefs(s).chosenBuildId).toBe("x");
  });
});
