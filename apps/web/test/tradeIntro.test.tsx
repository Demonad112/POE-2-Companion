import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ManualPriceCheck } from "@/components/trade/ManualPriceCheck";
import { PersistedStateProvider } from "@/hooks/usePersistedState";

// The static HTML is the page before any data: it is the first thing a phone paints and a screen reader reads.
const html = renderToStaticMarkup(createElement(PersistedStateProvider, null, createElement(ManualPriceCheck)));

describe("Trade before its data loads (batch 4)", () => {
  it("shows the real intro, titles and labels, none of them hidden", () => {
    expect(html).toContain("Pick a base and the mods you want, then open the link.");
    expect(html).toMatch(/<h2[^>]*>Search<\/h2>/);
    expect(html).toMatch(/<h2[^>]*>Link<\/h2>/);
    expect(html).toContain("Base type");
    expect(html).toContain("Mods");
    expect(html).not.toMatch(/<section[^>]*aria-hidden/);
  });

  it("announces that it is loading without reading the whole page as a status", () => {
    expect(html).toMatch(/<span[^>]*role="status"[^>]*>Loading trade data…<\/span>/);
    expect(html.match(/role="status"/g)).toHaveLength(1);
  });
});
