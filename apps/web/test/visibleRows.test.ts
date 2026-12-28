/**
 * Batch 1, "hide unfinished content" (master plan, in git history): guide rows that aren't `confirmed` don't show.
 * Atlas traps and search strings are the one exception.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { atlasClusters, memoryForks } from "@/data/atlasTree";
import { ATLAS_POINT_SOURCES } from "@/data/atlasPoints";
import { commonMistakes } from "@/data/commonMistakes";
import { essences, patchDeltas, regexStrings } from "@/data/endgameUpdate";
import { glossary } from "@/data/glossary";
import { leagueQuestRows } from "@/data/leagueQuests";
import { oneZeroChanges, primerFacts, tierBreakpoints } from "@/data/mechanicsPrimer";
import { roadmapSteps } from "@/data/roadmap";
import { ROADMAP_STEP_IDS } from "@/data/roadmapIndex";
import { STEP_TITLES } from "@/data/stepTitles";
import { atlasTrapNodes } from "@/data/trapNodes";
import { ChecklistStep } from "@/components/checklist/ChecklistStep";
import { PersistedStateProvider } from "@/hooks/usePersistedState";
import { progressGroups } from "@/components/fx/sky/progressData";
import { SourceFlag } from "@/components/shared/SourceFlag";
import { routeSteps } from "@/lib/atlasRoute";
import { countIn } from "@/lib/progressCount";
import { orderedSteps } from "@/lib/roadmapOrder";
import { searchIndex } from "@/lib/searchIndex";
import { progressTotals, stepSummaries } from "@/lib/stepSummary";
import { defaultState, parsePersisted } from "@/lib/storage";
import { isShown } from "@/lib/visibleRows";

const HIDDEN_STEP = "step-build-strength-fork";
// Batch 7 hid the steps no 1.0 page backs (checked 2026-12-27).
const HIDDEN_STEPS = [
  "step-hilda-contract",
  "step-build-strength-fork",
  "step-doryani-revival",
  "step-delirium-part1",
  "step-abyss-breach",
  "step-level85-ascendancy",
  "step-spend-full-tree",
  "step-close-out-tree",
  "step-chain-hilda",
  "step-chain-vaal-temple",
  "step-juiced-loop",
];
const HIDDEN_MISTAKE = "m-ritual-tablets-during-bodach-parts";
const BATCH7_MISTAKES = [
  "m-defenses-before-tiers",
  "m-spread-atlas-points",
  "m-ignore-waystone-sustain",
  "m-rush-t15",
  "m-skip-fortress",
  "m-master-swap",
  "m-burn-tablets-early",
  "m-overstack-rarity",
  "m-corrupt-last-map",
  "m-difficulty-nodes",
  "m-golden-rule-tablets-while-questing",
  "m-atlas-trap-nodes",
  "m-clearing-maps-pre-atlas",
  "m-clearing-fortress-nodes",
  "m-quest-divinity-expectation",
  "m-boss-before-mechanic",
  "m-lineage-nodes-late",
  "m-alch-low-tiers",
];
const BATCH7_CLUSTERS = [
  "cluster-essence-corrupted-zone",
  "cluster-magic-monster-cleansed-area",
  "cluster-lineage-support-nodes",
  "cluster-doryani-exploration",
  "cluster-generic-quantity-rarity",
  "cluster-closeout-sequencing",
  "cluster-undergeared-opener",
  "cluster-breach-monster-count",
  "cluster-abyss-rogue-exile",
  "cluster-delirium-part1-willow",
  "cluster-delirium-part2-simulacrum",
  "cluster-ritual-subtree",
  "cluster-ritual-tablet-reroll",
  "cluster-ritual-tablet-sacrifice",
  "cluster-ritual-tablet-omens",
];
const HIDDEN_DELTAS = ["delta-hall-spawns", "delta-rakiata", "delta-azmeri"];
const BATCH7_DELTAS = ["delta-fortress-unlock", "delta-boss-resists", "delta-expedition", "delta-delirium"];
const HIDDEN_LEAGUE = [
  "campaign-league-a4-blood-behind-bars",
  "campaign-league-a5-blood-beneath-the-tombs",
];

const leagueRows = Object.values(leagueQuestRows).flat();
const hiddenIn = <T extends Parameters<typeof isShown>[0] & { id: string }>(rows: readonly T[]) =>
  rows.filter((r) => !isShown(r)).map((r) => r.id);

describe("what stays hidden after batch 6", () => {
  it("is exactly the rows with no 1.0 source", () => {
    expect(hiddenIn(roadmapSteps)).toEqual(HIDDEN_STEPS);
    expect(hiddenIn(commonMistakes).sort()).toEqual([HIDDEN_MISTAKE, ...BATCH7_MISTAKES].sort());
    expect(hiddenIn(patchDeltas).sort()).toEqual([...HIDDEN_DELTAS, ...BATCH7_DELTAS].sort());
    expect(hiddenIn(atlasClusters).sort()).toEqual([...BATCH7_CLUSTERS].sort());
    expect(hiddenIn(memoryForks)).toEqual([]);
    expect(hiddenIn(leagueRows)).toEqual(HIDDEN_LEAGUE);
    expect(hiddenIn(essences)).toEqual([]);
    expect(hiddenIn(tierBreakpoints.map((r) => ({ ...r, id: r.tier })))).toEqual(["T11"]);
  });

  it("leaves 21 steps, 27 Atlas entries, no mistakes, 3 patch rows and 15 league rows", () => {
    expect(orderedSteps).toHaveLength(21);
    expect(progressTotals().atlasTotal).toBe(27);
    expect(commonMistakes.filter(isShown)).toHaveLength(0);
    expect(patchDeltas.filter(isShown)).toHaveLength(3);
    expect(leagueRows.filter(isShown)).toHaveLength(15);
  });

  it("drops hidden ids from steps, totals, the Atlas route, the sky and search", () => {
    const listed = [
      ...orderedSteps.map((s) => s.id),
      ...ROADMAP_STEP_IDS,
      ...STEP_TITLES.map((s) => s.id),
      ...stepSummaries().flatMap((s) => [s.id, ...s.avoid.map((a) => a.id)]),
      ...progressTotals().stepIds,
      ...progressTotals().atlasIds,
      ...(["path", "forks", "late"] as const).flatMap((t) => routeSteps(t).map((s) => s.id)),
      ...progressGroups().flatMap((g) => g.ids),
      ...searchIndex.map((e) => e.id),
    ];
    for (const id of [...HIDDEN_STEPS, HIDDEN_MISTAKE, ...BATCH7_MISTAKES, ...BATCH7_CLUSTERS]) expect(listed, id).not.toContain(id);
  });

  it("keeps saved ticks on hidden ids, without counting them", () => {
    const state = defaultState();
    state.checklist.completedStepIds = [...roadmapSteps.map((s) => s.id)];
    state.atlas.allocatedClusterIds = atlasClusters.map((c) => c.id);
    state.atlas.allocatedForkIds = memoryForks.map((f) => f.id);
    const loaded = parsePersisted(JSON.stringify(parsePersisted(JSON.stringify(state))));
    expect(loaded.checklist.completedStepIds).toContain(HIDDEN_STEP);
    const { stepIds, atlasIds, atlasTotal } = progressTotals();
    expect(countIn(stepIds, loaded.checklist.completedStepIds)).toBe(stepIds.length);
    expect(countIn(atlasIds, [...loaded.atlas.allocatedClusterIds, ...loaded.atlas.allocatedForkIds])).toBe(atlasTotal);
  });
});

describe("shown step numbers", () => {
  it("run 1..21 with no gap, matching the Next step card's position", () => {
    const shown = orderedSteps.map((step) => {
      const row = createElement(ChecklistStep, { step, gates: [], avoid: [], isNext: false });
      const html = renderToStaticMarkup(createElement(PersistedStateProvider, null, row));
      return Number(html.match(/>#(?:<!-- -->)?(\d+)</)?.[1]);
    });
    expect(shown).toEqual(Array.from({ length: 21 }, (_, i) => i + 1));
    // NextStepCard counts "Step n of 21" by position in these summaries.
    expect(stepSummaries().map((s) => s.id)).toEqual(orderedSteps.map((s) => s.id));
  });
});

describe("Atlas traps and search strings (the one exception)", () => {
  it("stay, whether or not a second source backs them", () => {
    expect(atlasTrapNodes).toHaveLength(8);
    expect(regexStrings).toHaveLength(7);
    expect(atlasTrapNodes.filter((t) => !isShown(t))).toHaveLength(6);
    expect(regexStrings.filter((r) => !isShown(r))).toHaveLength(4);
    const found = new Set(searchIndex.map((e) => e.id));
    for (const t of atlasTrapNodes) expect(found.has(t.id), t.id).toBe(true);
  });

  it("draw no Unverified label, and keep their source links", () => {
    for (const row of [...atlasTrapNodes, ...regexStrings]) {
      const html = renderToStaticMarkup(createElement(SourceFlag, { source: row.source, hideUnverified: true }));
      expect(html, row.id).not.toMatch(/⚠ (Unverified|Conflicting)/);
      expect(html.split("<a ").length - 1, row.id).toBe(row.source.citations?.length ?? 0);
    }
  });
});

describe("single unverified sentences", () => {
  const step = (id: string) => orderedSteps.find((s) => s.id === id)!;

  it("are gone while their rows stay", () => {
    expect(ATLAS_POINT_SOURCES.pro).not.toContain("Precursor Tower");
    expect(step("step-chain-ritual").tips ?? []).toEqual([]);
    expect(JSON.stringify(step("step-enigma-chambers").tips)).not.toContain("portal out");
    expect(JSON.stringify(step("step-kill-divinity").tips)).not.toContain("Rakiata");
  });

  it("leave Basic showing only the tip it showed before on the Divinity and Ritual steps", () => {
    const core = (id: string) => (step(id).coreTips ?? []).map((i) => step(id).tips?.[i]);
    expect(core("step-kill-divinity")).toEqual([expect.stringMatching(/^This kill will NOT unlock your full Atlas/)]);
    expect(core("step-chain-ritual")).toEqual([]);
  });

  // CL4: a title that counts its points ("the three rules") shows that many in Basic too.
  it("show in Basic as many tips as a step's title counts", () => {
    const words: Record<string, number> = { two: 2, three: 3, four: 4, five: 5 };
    for (const s of orderedSteps) {
      const n = words[/\b(two|three|four|five) (rules|things|steps|tips)\b/i.exec(s.title)?.[1]?.toLowerCase() ?? ""];
      if (!n) continue;
      expect((s.coreTips ?? []).length + (s.why || s.description ? 1 : 0), s.id).toBeGreaterThanOrEqual(n);
    }
  });

  it("leave no 'unverified' or 'web-digest' in the text of any shown row", () => {
    const text = JSON.stringify([
      orderedSteps.map((s) => [s.title, s.why, s.description, s.tips, s.actionItems]),
      atlasClusters.filter(isShown).map((c) => [c.name, c.description, c.descriptionPro]),
      commonMistakes.filter(isShown).map((m) => [m.title, m.description]),
      patchDeltas.filter(isShown).map((d) => [d.system, d.before, d.now]),
      glossary.map((g) => [g.short, g.definition]),
      [...primerFacts, ...oneZeroChanges].filter(isShown).map((f) => [f.topic, f.short, f.detail]),
      ATLAS_POINT_SOURCES,
      searchIndex.map((e) => [e.title, e.subtitle]),
      atlasTrapNodes.map((t) => t.problem),
      regexStrings.map((r) => r.label),
    ]);
    expect(text).not.toMatch(/unverified|web[- ]digest|conflicting sources|on hold|paused/i);
  });
});
