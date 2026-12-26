import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CardFan } from "@/components/reliquary/CardFan";
import { BigCard } from "@/components/reliquary/BigCard";
import { LiveFan } from "@/components/reliquary/LiveFan";
import { ReliquaryCard } from "@/components/reliquary/ReliquaryCard";
import { RELIQUARY_CARDS as cards } from "@/data/reliquary";
import { cardHow } from "@/data/reliquaryDetails";

const crowbell = cards[1]!;
const count = (html: string, s: string) => html.split(s).length - 1;

describe("ReliquaryCard", () => {
  it("is a button named by its state and what a press does", () => {
    const html = renderToStaticMarkup(<ReliquaryCard card={crowbell} lit size="binder" onPress={() => {}} pressLabel="Open card" />);
    expect(html).toMatch(/^<button type="button"/);
    expect(html).toContain('<span class="sr-only">The Crowbell: +2 weapon set points, claimed. Open card</span>');
    expect(html).toContain("-640.webp 640w");
  });

  it("prints the short reward on a binder card and names the next and missed ones", () => {
    const html = (mark: "next" | "missed") => renderToStaticMarkup(<ReliquaryCard card={crowbell} lit={false} mark={mark} size="binder" />);
    expect(html("next")).toContain('<span class="rel-reward">+2 points</span>');
    expect(html("next")).toContain("weapon set points, next");
    expect(html("missed")).toContain("weapon set points, missed");
  });

  it.each(["peek", "deal"] as const)("%s is a picture without a name line or the large file", (size) => {
    const html = renderToStaticMarkup(<ReliquaryCard card={crowbell} lit={false} size={size} />);
    expect(html).toContain('role="img"');
    expect(html).toContain(", missing");
    expect(html).not.toContain("rel-name");
    expect(html).not.toContain("640");
  });
});

describe("CardFan", () => {
  it("is a picture of the newest cards that counts the rest", () => {
    const html = renderToStaticMarkup(<CardFan cards={cards} max={5} label="Lit cards" />);
    expect(count(html, "<li")).toBe(5);
    expect(html).toContain("Doryani:");
    expect(html).toContain("+21");
    expect(html).not.toContain("<button");
  });

  it("shows the empty text with no cards", () => {
    expect(renderToStaticMarkup(<CardFan cards={[]} max={5} label="x" empty="No cards lit yet." />)).toBe("No cards lit yet.");
  });
});

describe("LiveFan", () => {
  it.each(["hand", "deal"] as const)("%s holds all 26 as buttons that open a card", (kind) => {
    const html = renderToStaticMarkup(<LiveFan cards={cards} kind={kind} label="Your hand" onOpen={() => {}} onRaise={() => {}} />);
    expect(count(html, "<li")).toBe(26);
    expect(count(html, "<button")).toBe(26);
    expect(count(html, "Open card")).toBe(26);
  });

  it("shows the empty text with no cards", () => {
    expect(renderToStaticMarkup(<LiveFan cards={[]} kind="hand" label="x" empty="No cards lit yet." onOpen={() => {}} onRaise={() => {}} />)).toBe("No cards lit yet.");
  });
});

describe("BigCard", () => {
  const big = (id: string, turned: boolean) => renderToStaticMarkup(<BigCard card={cards.find((c) => c.id === id)!} lit turned={turned} onPick={() => {}} nameId="n" />);
  const sides = (html: string) => html.split('<div class="big-face big-back"');

  it("keeps every word off the picture: the how-to text is on the back only", () => {
    const [front, back] = sides(big("campaign-a1-beira", false));
    expect(front).toContain("-640.webp");
    expect(front).not.toContain("north of the start");
    expect(back).toContain(cardHow("campaign-a1-beira"));
  });

  it("makes the side facing away inert", () => {
    const inert = (html: string) => sides(html).map((side) => /inert=""/.test(side));
    expect(inert(big("campaign-a1-beira", false))).toEqual([false, true]);
    expect(inert(big("campaign-a1-beira", true))).toEqual([true, false]);
  });

  it("has the picks, the tip and whether they can change on the back", () => {
    const [front, back] = sides(big("campaign-a4-tattoos", true));
    expect(front).not.toContain("<button");
    expect(count(back!, "aria-pressed")).toBe(6);
    expect(back).toContain("Take the resistance on each tattoo");
    expect(back).toContain("Permanent. ");
  });
});
