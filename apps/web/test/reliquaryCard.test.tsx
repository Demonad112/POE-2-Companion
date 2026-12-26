import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CardFan } from "@/components/reliquary/CardFan";
import { ReliquaryCard } from "@/components/reliquary/ReliquaryCard";
import { RELIQUARY_CARDS as cards } from "@/data/reliquary";

const crowbell = cards[1]!;
const count = (html: string, s: string) => html.split(s).length - 1;

describe("ReliquaryCard", () => {
  it("is a button named by its state and what a press does", () => {
    const html = renderToStaticMarkup(<ReliquaryCard card={crowbell} lit size="deck" onPress={() => {}} pressLabel="Mark missing" />);
    expect(html).toMatch(/^<button type="button"/);
    expect(html).toContain('<span class="sr-only">The Crowbell: +2 weapon set points, claimed. Mark missing</span>');
    expect(html).toContain("-640.webp 640w");
  });

  it.each(["peek", "share", "thumb"] as const)("%s is a picture without a name line or the large file", (size) => {
    const html = renderToStaticMarkup(<ReliquaryCard card={crowbell} lit={false} size={size} />);
    expect(html).toContain('role="img"');
    expect(html).toContain(", missing");
    expect(html).not.toContain("rel-name");
    expect(html).not.toContain("640");
  });
});

describe("CardFan", () => {
  it("deals all 26 as buttons, one of them selected", () => {
    const html = renderToStaticMarkup(<CardFan cards={cards} size="hand" label="Your hand" selectedId={crowbell.id} onSelect={() => {}} />);
    expect(count(html, "<li")).toBe(26);
    expect(count(html, "<button")).toBe(26);
    expect(count(html, 'aria-pressed="true"')).toBe(1);
  });

  it("keeps the newest with max, counts the rest, and has nothing to press without onSelect", () => {
    const html = renderToStaticMarkup(<CardFan cards={cards} max={5} size="peek" label="Lit cards" />);
    expect(count(html, "<li")).toBe(5);
    expect(html).toContain("Doryani:");
    expect(html).toContain("+21");
    expect(html).not.toContain("<button");
  });

  it("shows the empty text with no cards", () => {
    expect(renderToStaticMarkup(<CardFan cards={[]} size="hand" label="x" empty="No cards lit yet." />)).toBe("No cards lit yet.");
  });
});
