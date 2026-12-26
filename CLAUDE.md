# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Claude Code

- "Merge when green": first confirm `ci-gate` is a required check on `main` (`gh api repos/Demonad112/POE-2-Companion/rules/branches/main` or `.../branches/main --jq .protection`). Auto-merge only waits for required checks.
  - Required: turn auto-merge on (cloud: `gh api -X PUT repos/Demonad112/POE-2-Companion/pulls/{n}/ccr/auto_merge -f merge_method=squash`), then confirm it (`.../pulls/{n} --jq .auto_merge` is not null). If GitHub refuses because nothing is left to wait for and `ci-gate` is green, merge it.
  - Not required: leave auto-merge off, wait for every check to be green, then merge.
  - A check-in is only a backup. Before ending, tell the user which PRs are still waiting.
- Plan first (plan mode) when a change touches both `packages/core` and `apps/web`.
- Give the findings first, then ask: a question popup can appear before the owner has seen them.
