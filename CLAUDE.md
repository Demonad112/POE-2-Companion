@AGENTS.md

## Claude Code

- Before opening a PR, run the code-reviewer subagent. Fix Must fix findings, and list any you reject, with the reason, in the PR body.
- When asked to "merge when green", merge each PR as soon as its checks pass. Wait without polling: run `gh pr checks --watch` in the background, or use a scheduled check-in or PR auto-fix. Do not end the session with green-pending PRs unmerged without telling the user what is left.
