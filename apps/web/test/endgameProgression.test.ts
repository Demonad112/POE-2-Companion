import { describe, expect, it } from "vitest";
import { applyImport, buildExport, parseImport } from "@/lib/progressTransfer";
import { defaultState, parsePersisted } from "@/lib/storage";
import { atlasClusters } from "@/data/atlasTree";
import { ATLAS_POINT_SOURCES, RETIRED_ATLAS_CLUSTER_IDS } from "@/data/atlasPoints";
import { roadmapSteps } from "@/data/roadmap";
import { STEP_TITLES } from "@/data/stepTitles";
import { searchIndex } from "@/lib/searchIndex";
import { ROADMAP_PHASE_LABELS } from "@/lib/constants";
import { pinnacleBosses } from "@/data/bosses";
import { patchDeltas } from "@/data/endgameUpdate";

const LEGACY = "cluster-abyss-lightless-legions";

describe("retired Lightless Legions node", () => {
  it("is gone from the active guide and search", () => {
    expect(RETIRED_ATLAS_CLUSTER_IDS).toContain(LEGACY);
    expect(atlasClusters.some((c) => c.id === LEGACY || /lightless/i.test(c.name))).toBe(false);
    expect(searchIndex.some((e) => /lightless legions/i.test(`${e.title} ${e.subtitle}`))).toBe(false);
  });

  it("keeps a legacy tick through export, import and reload", () => {
    const s = { ...defaultState(), atlas: { allocatedClusterIds: [LEGACY, "cluster-desert-adept"], allocatedForkIds: [] } };
    const r = parseImport(JSON.stringify(buildExport(s)));
    if (!r.ok) throw new Error(r.error);
    const merged = applyImport(defaultState(), r.data, "replace");
    expect(merged.atlas.allocatedClusterIds).toEqual([LEGACY, "cluster-desert-adept"]);
    expect(parsePersisted(JSON.stringify(merged)).atlas.allocatedClusterIds).toContain(LEGACY);
  });
});

describe("1.0 Arbiter progression", () => {
  it("never frames Atlas completion on the second kill as current", () => {
    const stale = /2 kills|two kills|kill #2|second[^.]{0,30}kill[^.]{0,60}(unlock|complete)/i;
    const lines = [
      ...roadmapSteps.flatMap((s) => [s.title, s.why ?? "", s.description, ...(s.tips ?? []), ...(s.actionItems ?? [])]),
      ...STEP_TITLES.map((s) => s.title),
      ...Object.values(ROADMAP_PHASE_LABELS),
      ...pinnacleBosses.flatMap((b) => [b.notes ?? "", ...b.gatingRequirements]),
      ...patchDeltas.map((d) => d.now),
    ];
    for (const line of lines) if (line && stale.test(line)) expect(line, line).toMatch(/0\.5\.5/);
  });

  it("explains core points in both modes, without the unverified single-source sentence", () => {
    expect(ATLAS_POINT_SOURCES.basic).toMatch(/75 points/);
    expect(ATLAS_POINT_SOURCES.basic).toMatch(/separate/);
    expect(ATLAS_POINT_SOURCES.basic).toMatch(/each Arbiter kill gives 3 points/);
    expect(ATLAS_POINT_SOURCES.basic).not.toMatch(/Precursor Tower/);
    expect(ATLAS_POINT_SOURCES.pro).toMatch(/Hotfix 2/);
    expect(ATLAS_POINT_SOURCES.pro).not.toMatch(/Unverified|Precursor Tower/);
  });

  it("adds Desert Adept as a guide node with Basic and Pro text", () => {
    const c = atlasClusters.find((x) => x.id === "cluster-desert-adept")!;
    expect(c.treeNodes).toEqual(["Desert Adept"]);
    expect(c.descriptionPro).toMatch(/1\.0\.0c/);
  });
});
