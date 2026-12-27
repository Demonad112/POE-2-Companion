/**
 * The owner's 1.0 research (docs/plans/research-1-0.md, answered 2026-12-24): corrected rows, rows that came back,
 * and the 1.0.1 list.
 */
import { describe, expect, it } from "vitest";
import { benchmarkGates } from "@/data/benchmarks";
import { pinnacleBosses } from "@/data/bosses";
import { CHECKED_GAME } from "@/data/checkedGame";
import { commonMistakes } from "@/data/commonMistakes";
import { oneZeroOneDeltas, patchDeltas, regexStrings } from "@/data/endgameUpdate";
import { leagueQuestRows } from "@/data/leagueQuests";
import { roadmapSteps } from "@/data/roadmap";
import { atlasTrapNodes } from "@/data/trapNodes";
import { isShown } from "@/lib/visibleRows";
import { planWaystones, WAYSTONE_GATES } from "@/lib/waystonePlan";

const step = (id: string) => roadmapSteps.find((s) => s.id === id)!;
const gate = (id: string) => benchmarkGates.find((g) => g.id === id)!;

describe("1.0.1 changes", () => {
  it("list the six changes, dated 1.0.1, from GGG's notes apart from the tablet row's research", () => {
    expect(oneZeroOneDeltas.map((d) => d.id)).toEqual([
      "delta-1-0-1-sevira",
      "delta-1-0-1-armaments",
      "delta-1-0-1-on-the-wind",
      "delta-1-0-1-mausoleum",
      "delta-1-0-1-conquerors",
      "delta-1-0-1-tablets",
    ]);
    for (const d of oneZeroOneDeltas) {
      const research = d.id === "delta-1-0-1-tablets";
      expect(d.source, d.id).toMatchObject({ asOfPatch: "1.0.1", sourceDoc: research ? "guides-1.0" : "patch-notes-1.0", verified: "confirmed" });
      if (!research) expect(d.source.note, d.id).toContain("community/post/24252");
      expect(JSON.stringify(d.now), d.id).not.toMatch(/still shows its 1\.0 text/);
    }
  });

  it("move the checked patch to 1.0.1 Hotfix 5 once its notes are read", () => {
    expect(CHECKED_GAME).toMatchObject({ patch: "1.0.1", hotfix: 5 });
  });

  it("take Armaments of Evil off the trap list and out of its search string", () => {
    expect(JSON.stringify([atlasTrapNodes, regexStrings])).not.toContain("Armaments");
  });
});

describe("corrected rows", () => {
  it("send the best Ritual tablets to the last body-part maps", () => {
    const s = step("step-chain-ritual");
    expect(s.description).toMatch(/best Ritual tablets.*last/);
    expect(`${s.why} ${s.description}`).not.toMatch(/without Ritual tablets/);
    expect(s.relatedMistakeIds ?? []).not.toContain("m-golden-rule-tablets-while-questing");
  });

  it("use the 1.0 quest tiers: T5, T10, T15", () => {
    expect(gate("b-waystone-breakpoints").label).toMatch(/T5\+.*T10\+.*T15\+/);
    expect(step("step-waystone-engine").actionItems!.at(-1)).toMatch(/spare T5 and T10/);
    expect(WAYSTONE_GATES.map((g) => g.tier)).toEqual([5, 10, 11, 15, 15]);
    expect(planWaystones(14).nextGate?.stepId).toBe("step-find-halls");
  });

  it("don't say T11 matches T15's loot", () => {
    const text = JSON.stringify([gate("b-t11-gear-floor"), step("step-t11-park"), commonMistakes.find((m) => m.id === "m-rush-t15")]);
    expect(text).not.toMatch(/95%|nearly all|rarely/);
  });

  it("name Olroth's drop the Shattered Triskelion", () => {
    const text = JSON.stringify([roadmapSteps, pinnacleBosses]);
    expect(text).not.toContain("Tiscalion");
    expect(step("step-chain-expedition").actionItems).toContain("Kill Olroth and take the Shattered Triskelion");
  });

  it("drop the wrong Rakiata and Ritual tablet claims, and the old readiness figures, from the boss notes", () => {
    expect(JSON.stringify(pinnacleBosses)).not.toMatch(/unequip it|not running Ritual tablets|5,000\+ life|80%\+/);
  });
});

describe("rows that came back", () => {
  it("name the Blood Basin zone in Acts 2 and 3 only", () => {
    const basin = (act: 2 | 3 | 4 | 5) => leagueQuestRows[act]!.find((s) => s.title.includes("Blood Basin"))!;
    expect(basin(2)).toMatchObject({ zone: "Mawdun Mine", verified: "confirmed" });
    expect(basin(3)).toMatchObject({ zone: "Gnawing Alcove", verified: "confirmed" });
    expect(basin(2).description).not.toMatch(/guess/);
    for (const act of [4, 5] as const) expect(basin(act).verified).toBe("unverified");
  });

  it("say how to retry a Corrupted Nexus, without the unanswered map boss claim", () => {
    const d = patchDeltas.find((x) => x.id === "delta-corrupted-nexus")!;
    expect(isShown(d)).toBe(true);
    expect(d.now).toMatch(/at least 4 modifiers/);
    expect(d.now).not.toMatch(/map boss/);
  });

  it("put the Barya tip back at T11", () => {
    expect(step("step-precursor-tower").tips!.at(-1)).toMatch(/Barya.*T11\+/);
  });
});
