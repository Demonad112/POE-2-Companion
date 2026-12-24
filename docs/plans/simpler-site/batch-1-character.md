# Batch 1: Character

**Result:** three always-open tabs, My Character, Builds, Compare. Paths are under `apps/web/src` unless noted.

### Task 1: closest match first (core)
- Create `packages/core/src/compare/closest.ts`, export from `index.ts`; test `packages/core/test/closest.test.ts`.
- `interface MatchTarget { className: string | null; level: number | null }`
- `closestFirst<T extends MatchTarget>(mine: MatchTarget | null, items: readonly T[]): T[]`: same base class (`baseClassOf`, so "Lich" matches "Witch") first, then smallest level gap, unknown level last, ties keep input order; `mine` null returns the input order; never mutates.
- [ ] failing test for each rule → implement → `npx vitest run test/closest.test.ts` → commit

### Task 2: names
- `lib/characterName.ts`: no name → `Your character` for every source.
- `lib/shareCard.ts` keeps `Path of Building build` for an unnamed code: a card someone else reads can't say "your".
- `lib/referenceBuild.ts`: `referenceName(ref: ReferenceBuild, decodedName?: string | null): string`: catalog → `ref.title`; manual → decoded name, else `ref.title` (`Pasted build`).
- `ReferenceSlot` puts that name on the decoded model before analysis, so every heading in the results shows it.

### Task 3: one loader for listed builds
- Create `lib/catalogBuilds.ts`: `ANALYZABLE_BUILDS` (the five, by level, from `canAnalyzeBuild`) and `loadCatalogBuild(build): Promise<{ ok: true; reference: ReferenceBuild } | { ok: false; error: string }>` (fetch, then `writeReference`; `title` is `build.name`, `id` is `catalog-<id>`). `BuildPicker`'s button uses it.
- Test: the five ids; writes only `REFERENCE_KEY`; a failed fetch leaves the old reference.

### Task 4: Builds tab
- `components/character/BuildList.tsx`: name, class and ascendancy, level, budget, **Analyse** and **Compare**, closest first. One line: these are goals, not targets for today.
- The page owns the reference (`lib/useReference.ts`) and passes it to `ReferenceSlot`; the paste box stays under "Or paste your own build code". With a build open, the list folds into "Choose another build".
- `#slot=reference` opens this tab.

### Task 5: Compare tab
- `components/character/ComparePanel.tsx`: picker with groups **Builds** and **Saved characters** (closest first in each; level and budget beside names); `CompareBoth` for a build, `CompareCharacters`' table for a saved character. Nothing is picked for the player.
- Saved side: latest snapshot. Your side: `toSnapshot` of the character on screen, so an unnamed code works too. Line: saved characters compare as of their last import.
- No character: say so, offer Load a character, Try an example character, and reopening a saved one.
- A pasted build stays in the picker for that tab after a listed one replaces it.
- `#slot=compare` and the old `#compare` open this tab. The Progress tab loses its Compare accordion.

### Task 6: example
- `ImportBar.tsx` `EXAMPLE_CODE_URL` → `oracle-detonate-dead-90.code.txt`. With the example loaded, its own build is last in the pickers.

### Task 7: specs, records, PR
- Specs: `reference-slot`, `example-character`, `builds`, and any that name the old labels. `STATE.md`.

**Done when** a player can open any of the five and see its real name, compare it with their own character and with a saved one, and their `localStorage` is byte-for-byte unchanged by all of it.
