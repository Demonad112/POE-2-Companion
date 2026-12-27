import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ReliquaryPage } from "@/components/reliquary/ReliquaryPage";
import { PersistedStateProvider } from "@/hooks/usePersistedState";

/** The page as a new player sees it: nothing claimed, Act 1 open. */
const html = renderToStaticMarkup(<PersistedStateProvider><ReliquaryPage /></PersistedStateProvider>);
const words = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const count = (re: RegExp) => html.match(re)?.length ?? 0;

describe("Reliquary page, nothing claimed", () => {
  it("shows the next card's picture once: the binder page only marks its place", () => {
    expect(count(/<img[^>]*campaign-a1-beira/g)).toBe(1);
    expect(html).toMatch(/data-binder-card="campaign-a1-beira"[^]*?Next/);
  });

  it("lists every reward still to get in the act, not the first three", () => {
    const line = /data-left="5"[^>]*>(.*?)<\/p>/.exec(html)?.[1] ?? "";
    expect(line.replace(/<[^>]+>/g, "")).toBe("5 to go in Act 1: +10% Cold Res, +2 points, +30 Spirit, +2 points, +20 Life");
  });

  it("has a visible title, and leads with the reward instead of the zone", () => {
    expect(html).toMatch(/<h1(?![^>]*sr-only)[^>]*>Campaign Reliquary/);
    expect(html).toMatch(/<h2 id="rlq-next-title">\+10% Cold Resistance<\/h2>/);
  });

  it("offers the way past an act above the hand", () => {
    expect(html.indexOf("Already past")).toBeGreaterThan(0);
    expect(html.indexOf("Already past")).toBeLessThan(html.indexOf('aria-label="Act"'));
  });

  it("gives a meter to the two totals with a maximum only", () => {
    expect(count(/class="rlq-meter"/g)).toBe(2);
    expect(html).toMatch(/data-total="points"[^]*?rlq-meter/);
  });

  it("says claimed, not in your hand", () => {
    expect(words).toContain("0 of 26 claimed");
    expect(words).not.toMatch(/in your hand|binder|deck/i);
  });
});
