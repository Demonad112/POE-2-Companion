# Lessons: working in this repo

- (2026-12-29, #246) Ask for the merge yes in the chat that merges: one passed on from another chat was blocked twice. On trial.
- (2026-12-28, #215) Push to a draft PR early and before you stop: a cloud container is temporary, and finished work was stranded in one. On trial.
- (2026-12-28, #140) Read queued messages from other sessions before fixing something that broke on `main`: two sessions fixed the same thing. On trial.
- (2026-12-28, #140) Don't run `npm ci` or a build while tests are running: it can skew their results. On trial.
- (2026-12-28, #177) `git diff --name-only` misses new files (add `git ls-files --others --exclude-standard`), and `git log --merges` misses squash merges. On trial.
- (2026-12-28, #180) A branch GitHub deleted after its merge needs a plain `git push -u origin <branch>`: `--force-with-lease` is refused as stale. On trial.
- (2026-12-27, #174) Settings that don't parse switch every permission rule off, cloud sessions skip plugins a repo declares, and session links must not reach commits or PRs. Check: scripts/check-claude-setup.mjs
- (2026-12-31, #273) Upstream can release without a tag: read the version on its `master` too. Check: scripts/pob2/freshness.test.mjs
