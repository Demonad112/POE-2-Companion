import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parsePersisted } from "../src/lib/storage";

// Random saves: they exist only in players' browsers, so a mistake here can't be undone. The seed is fixed, so a run
// never differs from the last one. To search further, change it locally.
const RUNS = { seed: 20261229, numRuns: 500 };

const ids = fc.array(fc.string());
const figure = fc.option(fc.integer());
const row = fc.record({
  at: fc.string(), updatedUtc: fc.option(fc.string()), key: fc.string({ minLength: 1 }), level: figure, life: figure,
  energyShield: figure, ward: figure, armour: figure, evasion: figure, pool: figure, ehp: figure, fire: figure, cold: figure,
  lightning: figure, chaos: figure, dps: figure, weakestHit: figure, passives: fc.integer(), schema: fc.constant(2),
});
const parts = {
  checklist: fc.record({ completedStepIds: ids, completedActionItemKeys: ids, hideCompleted: fc.boolean(), highestTier: fc.integer() }),
  atlas: fc.record({ allocatedClusterIds: ids, allocatedForkIds: ids }),
  dashboard: fc.record({ lastQuizAnswers: fc.dictionary(fc.string(), fc.string()), pinnedStrategyId: fc.string() }),
  character: fc.record({ snapshots: fc.array(row) }),
  farm: fc.record({ loadouts: fc.dictionary(fc.string(), fc.jsonValue()) }),
  gems: fc.dictionary(fc.string(), fc.jsonValue()),
  campaign: fc.record({ doneStepIds: ids, picks: fc.dictionary(fc.string(), fc.array(fc.option(fc.nat())), { minKeys: 1 }) }),
  prefs: fc.record({
    homeStart: fc.constantFrom("dashboard", "farming", "character", null),
    playerStage: fc.constantFrom("new", "campaign", "maps", "farming", null),
    currentAct: fc.option(fc.integer({ min: 1, max: 6 })),
    chosenBuildId: fc.option(fc.string()),
    proDetail: fc.boolean(),
  }),
};
type Part = keyof typeof parts;
const names = Object.keys(parts) as Part[];
const save = fc.record(parts);
// As the browser holds it: text, so what JSON can't say never reaches the code.
const stored = (value: unknown) => JSON.parse(JSON.stringify(value)) as Record<string, unknown>;

describe("parsePersisted, on random saves", () => {
  it("never throws, whatever is stored", () => {
    fc.assert(fc.property(fc.oneof(fc.string(), fc.json()), (raw) => void parsePersisted(raw)), RUNS);
  });

  it("keeps every part of a good save", () => {
    fc.assert(fc.property(save, (value) => {
      expect(parsePersisted(JSON.stringify(value))).toMatchObject(stored(value));
    }), RUNS);
  });

  it("reads back what it wrote, damaged saves included", () => {
    const damaged = fc.record(Object.fromEntries(names.map((n) => [n, fc.oneof(parts[n] as fc.Arbitrary<unknown>, fc.jsonValue())])), { requiredKeys: [] });
    fc.assert(fc.property(damaged, (value) => {
      const once = parsePersisted(JSON.stringify(value));
      expect(parsePersisted(JSON.stringify(once))).toEqual(stored(once));
    }), RUNS);
  });

  it("junk inside a list costs only the junk", () => {
    const junk = fc.array(fc.jsonValue().filter((v) => typeof v !== "string"));
    fc.assert(fc.property(save, junk, (value, bad) => {
      const mixed = (good: unknown[]) => [...bad, ...good, ...bad];
      const out = parsePersisted(JSON.stringify({
        ...value,
        checklist: { ...value.checklist, completedStepIds: mixed(value.checklist.completedStepIds), hideCompleted: "yes" },
        atlas: { ...value.atlas, allocatedClusterIds: mixed(value.atlas.allocatedClusterIds) },
        character: { snapshots: mixed(value.character.snapshots) },
        campaign: { ...value.campaign, doneStepIds: mixed(value.campaign.doneStepIds) },
      }));
      expect(out.checklist.completedStepIds).toEqual(value.checklist.completedStepIds);
      expect(out.checklist.completedActionItemKeys).toEqual(value.checklist.completedActionItemKeys);
      expect(out.atlas).toEqual(value.atlas);
      expect(out.character).toEqual(value.character);
      expect(out.campaign).toEqual(stored(value.campaign));
    }), RUNS);
  });

  it("one damaged part leaves the others as they were", () => {
    fc.assert(fc.property(save, fc.constantFrom(...names), fc.jsonValue(), (value, broken, junk) => {
      const good = parsePersisted(JSON.stringify(value));
      const out = parsePersisted(JSON.stringify({ ...value, [broken]: junk }));
      for (const name of names) if (name !== broken) expect(out[name]).toEqual(good[name]);
    }), RUNS);
  });
});
