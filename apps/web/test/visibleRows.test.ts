/**
 * Batch 1, "hide unfinished content" (docs/plans/master-plan.md): guide rows that aren't `confirmed` don't show.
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
import { tierBreakpoints } from "@/data/mechanicsPrimer";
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
const HIDDEN_CLUSTER = "cluster-ritual-quest-passives";
const HIDDEN_MISTAKE = "m-ritual-tablets-during-bodach-parts";
const HIDDEN_DELTAS = ["delta-hall-spawns", "delta-rakiata", "delta-corrupted-nexus", "delta-delirium", "delta-azmeri", "delta-trials-bonuses"];
const HIDDEN_LEAGUE = [
  "campaign-league-a2-what-lies-sealed",
  "campaign-league-a3-blood-among-the-filth",
  "campaign-league-a4-blood-behind-bars",
  "campaign-league-a5-blood-beneath-the-tombs",
];
const HIDDEN_ESSENCES = ["horror", "hysteria", "abyss", "battle", "enhancement", "body", "ruin", "sorcery"].map((n) => `ess-${n}`);

const leagueRows = Object.values(leagueQuestRows).flat();
const hiddenIn = <T extends Parameters<typeof isShown>[0] & { id: string }>(rows: readonly T[]) =>
  rows.filter((r) => !isShown(r)).map((r) => r.id);

describe("what batch 1 hides", () => {
  it("is exactly the rows the plan lists", () => {
    expect(hiddenIn(roadmapSteps)).toEqual([HIDDEN_STEP]);
    expect(hiddenIn(commonMistakes)).toEqual([HIDDEN_MISTAKE]);
    expect(hiddenIn(patchDeltas)).toEqual(HIDDEN_DELTAS);
    expect(hiddenIn(atlasClusters)).toEqual([HIDDEN_CLUSTER]);
    expect(hiddenIn(memoryForks)).toEqual([]);
    expect(hiddenIn(leagueRows)).toEqual(HIDDEN_LEAGUE);
    expect(hiddenIn(essences)).toEqual(HIDDEN_ESSENCES);
    expect(tierBreakpoints.filter((r) => isShown(r)).map((r) => r.tier)).toHaveLength(1);
  });

  it("leaves 31 steps, 41 Atlas entries, 18 mistakes, 4 patch rows and 13 league rows", () => {
    expect(orderedSteps).toHaveLength(31);
    expect(progressTotals().atlasTotal).toBe(41);
    expect(commonMistakes.filter(isShown)).toHaveLength(18);
    expect(patchDeltas.filter(isShown)).toHaveLength(4);
    expect(leagueRows.filter(isShown)).toHaveLength(13);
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
    for (const id of [HIDDEN_STEP, HIDDEN_CLUSTER, HIDDEN_MISTAKE]) expect(listed, id).not.toContain(id);
  });

  it("keeps saved ticks on hidden ids, without counting them", () => {
    const state = defaultState();
    state.checklist.completedStepIds = [...roadmapSteps.map((s) => s.id)];
    state.atlas.allocatedClusterIds = atlasClusters.map((c) => c.id);
    state.atlas.allocatedForkIds = memoryForks.map((f) => f.id);
    const loaded = parsePersisted(JSON.stringify(parsePersisted(JSON.stringify(state))));
    expect(loaded.checklist.completedStepIds).toContain(HIDDEN_STEP);
    expect(loaded.atlas.allocatedClusterIds).toContain(HIDDEN_CLUSTER);
    const { stepIds, atlasIds, atlasTotal } = progressTotals();
    expect(countIn(stepIds, loaded.checklist.completedStepIds)).toBe(stepIds.length);
    expect(countIn(atlasIds, [...loaded.atlas.allocatedClusterIds, ...loaded.atlas.allocatedForkIds])).toBe(atlasTotal);
  });
});

describe("shown step numbers", () => {
  it("run 1..31 with no gap, matching the Next step card's position", () => {
    const shown = orderedSteps.map((step) => {
      const row = createElement(ChecklistStep, { step, gates: [], avoid: [], isNext: false });
      const html = renderToStaticMarkup(createElement(PersistedStateProvider, null, row));
      return Number(html.match(/>#(?:<!-- -->)?(\d+)</)?.[1]);
    });
    expect(shown).toEqual(Array.from({ length: 31 }, (_, i) => i + 1));
    // NextStepCard counts "Step n of 31" by position in these summaries.
    expect(stepSummaries().map((s) => s.id)).toEqual(orderedSteps.map((s) => s.id));
  });
});

describe("Atlas traps and search strings (the one exception)", () => {
  it("stay, and stay marked unverified in the data", () => {
    expect(atlasTrapNodes).toHaveLength(9);
    expect(regexStrings).toHaveLength(7);
    expect(atlasTrapNodes.filter((t) => !isShown(t))).toHaveLength(8);
    expect(regexStrings.filter((r) => !isShown(r))).toHaveLength(7);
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
  it("are gone while their rows stay", () => {
    const step = (id: string) => orderedSteps.find((s) => s.id === id)!;
    expect(step("step-doryani-revival").tips ?? []).toEqual([]);
    expect(step("step-juiced-loop").tips ?? []).toEqual([]);
    expect(step("step-chain-delirium").description).not.toContain("Recurring Nightmares");
    expect(glossary.find((g) => g.id === "g-charm")!.definition).not.toContain("Idol of Maxarius");
    expect(ATLAS_POINT_SOURCES.pro).not.toContain("Precursor Tower");
  });

  it("leave no 'unverified' in the text of any shown row", () => {
    const text = JSON.stringify([
      orderedSteps.map((s) => [s.title, s.why, s.description, s.tips, s.actionItems]),
      atlasClusters.filter(isShown).map((c) => [c.name, c.description, c.descriptionPro]),
      commonMistakes.filter(isShown).map((m) => [m.title, m.description]),
      patchDeltas.filter(isShown).map((d) => [d.system, d.before, d.now]),
      glossary.map((g) => [g.short, g.definition]),
      ATLAS_POINT_SOURCES,
      searchIndex.map((e) => [e.title, e.subtitle]),
      atlasTrapNodes.map((t) => t.problem),
      regexStrings.map((r) => r.label),
    ]);
    expect(text).not.toMatch(/unverified|conflicting sources|on hold|paused/i);
  });
});
