# Batch 3: About the data

Paths are under `apps/web/src`.

### Task 1: one page at `/methodology`
- Title "About the data". Order: current data status (`#data-contract`), latest changes (`#latest-changes`), how the numbers work (every other section, same ids), older changes in a closed `<details id="older-changes">`.
- Latest: the newest `CHANGELOG` entries; older: the rest. No entry is dropped or shown twice. Keep every anchor `/whats-new` had.
- Test: every id in `METHODOLOGY_SECTIONS` before this batch is still in the page, plus `farm-planner`. A hash inside a closed fold opens it.

### Task 2: retire `/whats-new`
- Remove the route from `app/`, `routes.ts` and `worker/errBeacon.ts` together (old clients then count as `other`). Add to `public/_redirects`: `/whats-new /methodology/ 302` and `/whats-new/ /methodology/ 302`.
- Repoint `searchIndex`, `companionTree`, `navLinks`, `NavMenu`, `Footer`, `PatchVersionBanner`, `LaunchStrip`, `DataStatusList`. One link per menu, labelled About the data. Links about changes go to `/methodology/#latest-changes`.
- Test: no source file outside `_redirects` contains `/whats-new`.

### Task 3: specs, records, PR
- `info-pages`, `nav`, `a11y`, `pages` and others that open `/whats-new`. `js-budget.json` loses the route. `STATE.md`, `DESIGN.md`.

**Done when** old section links land in the right place and nothing links to `/whats-new`.
