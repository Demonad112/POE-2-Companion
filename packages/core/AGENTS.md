# packages/core

Paths are from the repo root.

- Core golden tests (`packages/core/test/golden.test.ts`) pin a stable projection of `analyze()` output for a reference character and patched variants. See `packages/core/test/golden/README.md`. To update after an intended change: `npx vitest run -u` in `packages/core` (or `UPDATE_GOLDEN=1` for `gear-score-reference`), review the diff, and commit the `*.expected.json` files with the change. What counts as intended or a regression: `docs/runbooks/pob-upgrade.md`.
