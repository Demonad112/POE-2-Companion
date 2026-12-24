# Batch 2: hide Start here and Builds

Paths are under `apps/web/src` unless noted. Page code and data stay.

### Task 1: the switch
- Create `lib/pageAvailability.ts` after `farmAvailability.ts`: `START_PUBLIC = false`, `BUILDS_PUBLIC = false`, `isHiddenHref(href)`, `withoutHidden(items)` (also applies `withoutHiddenFarm`). Nav, footer, search, sitemap, 404, `dataStatus` rows read it. Both pages get `robots: { index: false }` while hidden. Routes stay in `routes.ts` and `errBeacon.ts`.
- Test: `/start`, `/start/`, `/start/#stage`, `/builds?x` hidden; `/starters` not.

### Task 2: navigation
- Header (`PRIMARY_LINKS`): Campaign, Checklist, Atlas, Character, Trade, plain links. Remove `EndgameMenu` and the `playerStage === "farming"` case in `NavBar`. Farm's link comes back with `FARM_PUBLIC`.
- Phone: Home, Campaign, Checklist, Character, More. More reaches Atlas, Trade and the info pages.

### Task 3: `lib/nextStep.ts`, shared with batch 4
```ts
export interface StepRef { id: string; title: string }
export interface NextStep { list: 'campaign' | 'checklist'; step: StepRef; started: boolean }
/** null: the Checklist is finished. */
export function nextStep(o: { campaign: readonly StepRef[]; checklist: readonly StepRef[]; campaignDone: readonly string[]; checklistDone: readonly string[] }): NextStep | null
export const stepHref: (n: NextStep) => string  // '/campaign#id' | '/checklist#id'
```
- Any Checklist step ticked → next Checklist step. Campaign steps only → next Campaign step, then Checklist once Campaign is finished. Nothing → first Checklist step with `started: false`. Only ids in the lists count, so retired ids are ignored.

### Task 4: Home (content and links only)
- Two cards: Campaign (`/campaign`, `n / total steps`) and Checklist. Remove `DataStatusList` from Home. `HomeProgress` uses `nextStep`; its count follows the list shown. Campaign reaches the client as ids and titles only.

### Task 5: Campaign
- Remove `ChosenBuild` from the page. A `#campaign-…` hash opens that step's act, so Home's link lands; change nothing else.

### Task 6: redirects
- `apps/web/public/_redirects`, exactly:
```
/start    /campaign/                  302
/start/   /campaign/                  302
/builds   /character/#slot=reference  302
/builds/  /character/#slot=reference  302
```
- Unit test on the file's rows. Check with `wrangler dev` on `out/`, then on the branch preview, once with the service worker installed.

### Task 7: saves, specs, records, PR
- `playerStage` and `chosenBuildId` still load (test). Specs per the handoff list. `STATE.md`, `PRODUCT.md` (starter builds), `DESIGN.md` (navigation), `js-budget.json` only if a page's real size needs it.

**Done when** no reachable page links to `/start` or `/builds`, the four addresses redirect, and saved ticks load.
