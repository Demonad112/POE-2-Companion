import { describe, expect, it } from "vitest";
import { CAMPAIGN_STEP_IDS, campaignActs } from "@/data/campaign";
import { parsePersisted } from "@/lib/storage";

describe("campaign data", () => {
  it("has Acts 1-6, with Acts 5-6 new in 1.0 and empty", () => {
    expect(campaignActs.map((a) => a.act)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const a of campaignActs.slice(4)) {
      expect(a.newIn).toBe("1.0");
      expect(a.steps).toHaveLength(0);
    }
  });

  it("keeps every row unverified with a source and as-of patch, and guesses no numbers", () => {
    for (const a of campaignActs) {
      expect(a.source.verified).toBe("unverified");
      expect(a.source.asOfPatch).toBeTruthy();
      expect(a.levelTarget).toBeUndefined();
      for (const c of a.checkpoints) expect(c.text).toBeUndefined();
      for (const s of a.steps) expect(s.verified).toBe("unverified");
    }
  });

  it("uses unique campaign- prefixed step ids", () => {
    expect(new Set(CAMPAIGN_STEP_IDS).size).toBe(CAMPAIGN_STEP_IDS.length);
    for (const id of CAMPAIGN_STEP_IDS) expect(id.startsWith("campaign-")).toBe(true);
  });

  it("salvages stored campaign progress", () => {
    const s = parsePersisted(JSON.stringify({ campaign: { doneStepIds: ["campaign-x", 5] } }));
    expect(s.campaign?.doneStepIds).toEqual(["campaign-x"]);
  });
});
