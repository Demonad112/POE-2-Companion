import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { BuildPickerView } from "@/components/builds/BuildPicker";
import { activeFilterCount, BUILDS, filterBuilds, NO_FILTERS, type BuildFilters } from "@/data/starterBuilds";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

const render = (filters: BuildFilters) =>
  renderToStaticMarkup(
    createElement(BuildPickerView, { filters, setFilters: () => {}, open: false, setOpen: () => {}, chosenBuildId: null, setChosenBuildId: () => {} }),
  );

describe("phone Filters button (batch 2)", () => {
  it("counts each filter that is set", () => {
    expect(activeFilterCount(NO_FILTERS)).toBe(0);
    expect(activeFilterCount({ ...NO_FILTERS, stage: "starter", leagueStart: true, className: "Druid" })).toBe(3);
  });

  it("still applies the active filters while they are collapsed", () => {
    const filters: BuildFilters = { ...NO_FILTERS, stage: "endgame" };
    const expected = filterBuilds(BUILDS, filters).length;
    expect(expected).toBeGreaterThan(0);
    expect(expected).toBeLessThan(BUILDS.length);
    const html = render(filters);
    expect(html.match(/data-testid="build-card"/g)).toHaveLength(expected);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("Filters (1 active)");
  });
});

describe("build cards (UI batch)", () => {
  it("says the import and Reference Build notes once, not on every card", () => {
    const html = render(NO_FILTERS);
    expect(html.match(/copy it to import it/g)).toHaveLength(1);
    expect(html.match(/leaves your saved character alone/g)).toHaveLength(1);
  });
});
