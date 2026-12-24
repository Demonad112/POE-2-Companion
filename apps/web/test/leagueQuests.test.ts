import { describe, expect, it } from "vitest";
import { CAMPAIGN_REWARD_TOTALS, CAMPAIGN_STEP_IDS, RETIRED_STEP_IDS, campaignActs } from "@/data/campaign";
import { glossary } from "@/data/glossary";
import {
  LEAGUE_QUESTS,
  LEAGUE_QUEST_STEP_IDS,
  leagueGlossary,
  leagueNoteForAct,
  leagueQuestRows,
  leagueQuestsActive,
  leagueQuestsForAct,
} from "@/data/leagueQuests";

const ON = [LEAGUE_QUESTS.league, "Standard"];
const allRows = Object.values(leagueQuestRows).flat();

describe("league quest rows (Conquerors of Wraeclast)", () => {
  it("show only while switched on and the league is the current trade league", () => {
    expect(leagueQuestsActive(ON)).toBe(LEAGUE_QUESTS.enabled);
    expect(leagueQuestsActive(["Standard"])).toBe(false);
    expect(leagueQuestsActive(["Some Later League", LEAGUE_QUESTS.league])).toBe(false);
    for (const act of [1, 2, 3, 4, 5, 6] as const) {
      expect(leagueQuestsForAct(act, ["Some Later League", "Standard"])).toEqual([]);
      expect(leagueNoteForAct(act, ["Some Later League"])).toBeUndefined();
    }
    expect(leagueGlossary(["Some Later League"])).toEqual([]);
  });

  it("cover Acts 1 to 5 and note that Act 6 has none", () => {
    for (const act of [1, 2, 3, 4, 5] as const) expect(leagueQuestRows[act]?.length).toBeGreaterThan(0);
    expect(leagueQuestRows[6]).toBeUndefined();
    if (leagueQuestsActive(ON)) expect(leagueNoteForAct(6, ON)).toMatch(/no league quests in Act 6/);
  });

  it("use their own append-only ids that never collide with the core campaign", () => {
    expect(new Set(LEAGUE_QUEST_STEP_IDS).size).toBe(LEAGUE_QUEST_STEP_IDS.length);
    for (const id of LEAGUE_QUEST_STEP_IDS) {
      expect(id).toMatch(/^campaign-league-a[1-5]-/);
      expect(CAMPAIGN_STEP_IDS).not.toContain(id);
      expect(RETIRED_STEP_IDS).not.toContain(id);
    }
  });

  it("stay out of the core campaign and its reward totals", () => {
    const core = new Set(campaignActs.flatMap((a) => a.steps.map((s) => s.id)));
    for (const s of allRows) {
      expect(core.has(s.id)).toBe(false);
      expect(s.rewards).toBeUndefined();
      expect(s.choice).toBeUndefined();
    }
    expect(CAMPAIGN_REWARD_TOTALS.passivePoints).toBe(24);
    expect(CAMPAIGN_REWARD_TOTALS.spirit).toBe(100);
  });

  it("mark a row confirmed only with two sources, and keep the Act 4 and 5 Blood Basin quests unverified", () => {
    for (const s of allRows) {
      expect(s.sources?.length ?? 0).toBeGreaterThanOrEqual(2);
      if (/^campaign-league-a[45]-blood-/.test(s.id)) expect(s.verified).toBe("unverified");
      else expect(s.verified).toBe("confirmed");
    }
  });

  it("leave out the rejected 'secret' Act 5 rewards", () => {
    const text = JSON.stringify(leagueQuestRows).toLowerCase();
    expect(text).not.toContain("chaos resistance");
    expect(text).not.toContain("passive point");
    expect(text).not.toContain("secret");
  });

  it("put the league glossary terms after the core ones, so they win inline while the league is on", () => {
    const ids = glossary.map((g) => g.id);
    if (leagueQuestsActive()) {
      expect(ids.slice(-2)).toEqual(["g-league-reforging-bench", "g-league-forgemark"]);
    } else {
      expect(ids.some((id) => id.startsWith("g-league-"))).toBe(false);
    }
    for (const g of leagueGlossary(ON)) expect(g.short.length).toBeLessThanOrEqual(90);
  });
});
