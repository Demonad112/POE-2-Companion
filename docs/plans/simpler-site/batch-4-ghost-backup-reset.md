# Batch 4: ghost, backup and reset

Paths are under `apps/web/src`. Uses `nextStep` and `stepHref` from batch 2.

### Task 1: Campaign titles for the ghost
- Create `data/campaignStepTitles.ts` like `data/stepTitles.ts`: `CAMPAIGN_STEP_TITLES: readonly StepTitle[]`, plus a drift test against `campaignActs`.

### Task 2: the ghost follows the player
- `NodeContext.step` becomes `NextStep | null`. `next` and `tip` name the step and link with `stepHref`. With nothing ticked, `next` offers "Campaign" and "Checklist".
- `PAGE_START['/campaign/']` is a new node `campaign`: the next unticked Campaign step, or the Checklist once Campaign is finished, whatever is ticked in the Checklist.
- The hop counts Campaign ticks as progress. `tour2` mentions Campaign and the Checklist. Lines stay within 140 characters.
- Tests: the three rows of the rule, the `campaign` node, retired ids ignored.

### Task 3: backup
- `ProgressTransfer`: names Campaign, Checklist and Atlas; says saved characters are not in the file; same words in the import dialog. The section gets `id="backup"`. The footer gets "Back up progress" → `/checklist#backup`.
- Test: export, reset, import restores `campaign.doneStepIds`.

### Task 4: reset
- The dialog names Campaign ticks and saved characters as well as what it names now, and offers "Back up first" (closes the dialog, opens the backup box). `useResetProgress` does not change. Name only what the reset really deletes: check whether the recent-characters list survives and word it to match.

### Task 5: specs, records, PR
- `companion`, `interactions`, `layout`, `checklist`. A `docs/state/` file.

**Done when** a player with only Campaign ticks is sent to their next Campaign step, and a backup restores those ticks after a reset.
