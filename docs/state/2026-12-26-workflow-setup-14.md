# Workflow setup

- **Done:** Workflow setup | `claude/workflow-setup-14` | One `ci-gate` check that also reports on docs-only PRs, auto-merge rule, state fragments, shorter `STATE.md`, finished plans and unused issue docs removed, a few never-break rules in root `AGENTS.md`, open-PR summary at session start, preflight allowed, `docs/working-with-claude.md`.
- **My steps:** require `ci-gate` on `main` (auto-merge doesn't wait without it). Widen the environment's network allowlist only if wanted. Paste the findings-first sentence from `docs/working-with-claude.md` into personal preferences.
