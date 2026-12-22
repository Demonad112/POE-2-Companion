@AGENTS.md

## Claude Code

- When asked to "merge when green", merge each PR as soon as its checks pass. Wait without polling: use PR auto-fix or a scheduled check-in. A docs-only PR has no checks, so merge it straight away. Do not end the session with green-pending PRs unmerged without telling the user what is left.
