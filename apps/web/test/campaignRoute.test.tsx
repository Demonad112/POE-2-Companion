import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { campaignActs, isRewardStep } from "@/data/campaign";
import { RELIQUARY_CARDS } from "@/data/reliquary";
import { CampaignChecklist } from "@/components/campaign/CampaignChecklist";
import { RewardRow } from "@/components/campaign/RewardRow";
import { PersistedStateProvider } from "@/hooks/usePersistedState";
import { campaignRoute, openingAct } from "@/lib/campaignRoute";

const rewards = campaignActs.flatMap((a) => a.steps.filter(isRewardStep).map((s) => s.id));
const inAct = (n: number) => campaignActs[n - 1]!.steps.filter(isRewardStep).map((s) => s.id);
const CROWBELL = "campaign-a1-crowbell";
const BENCH = "campaign-a1-salvaging-bench";
const count = (html: string, s: string) => html.split(s).length - 1;

describe("campaignRoute: one rule for the page", () => {
  it("counts 28 rewards, benches in and route zones out", () => {
    expect(campaignRoute(new Set())).toMatchObject({ claimed: 0, total: 28, now: 1, nextId: "campaign-a1-beira", missedIds: [] });
    expect(campaignRoute(new Set(["campaign-a5-slums"])).claimed).toBe(0);
    expect(campaignRoute(new Set(rewards))).toMatchObject({ claimed: 28, nextId: null });
  });

  it("calls a reward skipped in an earlier act missed, not next (CAMP-2)", () => {
    const r = campaignRoute(new Set([...inAct(1).filter((id) => id !== CROWBELL), "campaign-a2-kabala"]));
    expect([r.now, r.nextId, r.missedIds]).toEqual([2, "campaign-a2-charm-altar", [CROWBELL]]);
    expect(r.acts[0]!.steps.find((s) => s.id === CROWBELL)!.state).toBe("missed");
    expect(r.acts.map((a) => a.state)).toEqual(["past", "now", "ahead", "ahead", "ahead", "ahead"]);
    expect(r.acts[1]!.steps.map((s) => s.state)).toEqual(["claimed", "next", "open", "open"]);
  });

  it("opens on the act of the next reward, whatever act was saved before", () => {
    const done = new Set([...inAct(1), "campaign-a2-kabala"]);
    expect(openingAct(campaignRoute(done), 1)).toBe(2);
    // Going back for a missed one: its act opens.
    expect(openingAct(campaignRoute(new Set(rewards.filter((id) => id !== BENCH))), 6)).toBe(1);
    expect(openingAct(campaignRoute(new Set(rewards)), 2)).toBe(6);
  });

  it("keeps the saved act for a player who has claimed nothing", () => {
    expect(openingAct(campaignRoute(new Set()), 4)).toBe(4);
    expect(openingAct(campaignRoute(new Set()), null)).toBe(1);
  });
});

describe("the reward rows", () => {
  const step = campaignActs[0]!.steps[0]!;
  const card = RELIQUARY_CARDS[0];
  const row = (state: "claimed" | "next" | "missed" | "open", bench = false) =>
    renderToStaticMarkup(
      <RewardRow step={bench ? campaignActs[0]!.steps.find((s) => s.id === BENCH)! : step} card={bench ? undefined : card} state={state} picks={undefined} onToggle={() => {}} onOpen={() => {}} />,
    );

  it("gives the gold button to the next reward alone", () => {
    expect(row("next")).toContain("btn-primary");
    for (const s of ["open", "missed", "claimed"] as const) expect(row(s)).not.toContain("btn-primary");
  });

  it("folds a claimed reward to its name, what it gave and an unclaim button", () => {
    const html = row("claimed");
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-label="Done: Kill Beira of the Rotten Pack in Clearfell. Claimed"');
    expect(html).toMatch(/<details[^>]*><summary/);
  });

  it("marks a skipped reward missed in words", () => {
    expect(row("missed")).toContain("Missed");
    expect(row("open")).not.toContain("Missed");
  });

  it("gives a bench a row like the others, without a card", () => {
    const html = row("next", true);
    expect(html).toContain("Salvaging Bench");
    expect(html).toContain("btn-primary");
    expect(html).not.toContain("rel-card");
  });
});

describe("the page before the first claim", () => {
  const html = renderToStaticMarkup(
    <PersistedStateProvider>
      <CampaignChecklist />
    </PersistedStateProvider>,
  );

  it("has one gold button, one count of all rewards and no amber banner", () => {
    expect(count(html, "btn-primary")).toBe(1);
    expect(html).toContain("0 of 28 rewards claimed");
    expect(html).toContain("Checked against 1.0 guides");
    expect(html).not.toContain("bg-accent/10");
  });

  it("keeps the Reliquary to one line until there is a card in it (CAMP-3)", () => {
    expect(html).toContain("0 of 26 cards");
    expect(html).not.toContain("data-share-total");
  });

  it("puts the next reward before everything but the title and the acts", () => {
    const at = (s: string) => html.indexOf(s);
    expect(at("<h1")).toBeLessThan(at('aria-label="Acts"'));
    expect(at('aria-label="Acts"')).toBeLessThan(at("btn-primary"));
    expect(at("btn-primary")).toBeLessThan(at("data-share-card"));
    expect(at("btn-primary")).toBeLessThan(at("data-campaign-banner"));
  });
});
