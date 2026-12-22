# packages/pob-calc

Paths are from the repo root.

- **Browser PoB engine**: built in this repo from `packages/pob-calc` (`@poe2/pob-calc`, moved from `Demonad112/disco-pob-calc`): PoB2's Lua from `vendor/pob2` (a symlink inside the package) on patched PUC Lua 5.2 compiled to WebAssembly with emsdk. Its own README has the build, test and PoB2-bump steps; CI's `pob-calc` job (`.github/workflows/pob-calc-build.yml`, path-filtered) builds and tests it, and a `pob-calc-vX.Y.Z-N` tag publishes the release tarball (`pob-calc-release.yml`). `apps/web/scripts/fetch-pob-calc.mjs` downloads the release pinned in `apps/web/pob-calc.lock.json` at build time; `src/lib/usePobEngine.ts` runs it and core's `pob/engine.ts` applies the result. It refuses codes whose declared passive tree differs from the shipped data (`unsupportedTree`).
