# packages/core

Paths are from the repo root.

- Core golden tests (`packages/core/test/golden.test.ts`) pin a stable projection of `analyze()` output for a reference character and patched variants. See `packages/core/test/golden/README.md`. To update after an intended change: `npx vitest run -u` in `packages/core` (or `UPDATE_GOLDEN=1` for `gear-score-reference`), review the diff, and commit the `*.expected.json` files with the change. What counts as intended or a regression: `docs/runbooks/pob-upgrade.md`.
- Passive tree check: the check in `packages/core/src/tree/index.ts` (`checkTreeVersion`) marks a character stale if node ids are missing **or** the character's declared tree version differs from the data's `treeName`. When it is stale, keystones aren't trusted from the tree. Keep that gate whenever the tree data is touched.
