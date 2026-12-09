import { describe, expect, it } from "vitest";
import { NO_FILTERS, STARTER_BUILDS, filterBuilds, filtersFromQuery } from "@/data/starterBuilds";
import { getPrefs, parsePersisted } from "@/lib/storage";

describe("starter builds (F6)", () => {
  it("has unique ids and every row carries a source with asOfPatch and a verification state", () => {
    expect(new Set(STARTER_BUILDS.map((b) => b.id)).size).toBe(STARTER_BUILDS.length);
    for (const b of STARTER_BUILDS) {
      expect(b.source.asOfPatch).toBeTruthy();
      expect(b.source.verified).toBeTruthy();
      expect(b.status).toBe("pending");
    }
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
