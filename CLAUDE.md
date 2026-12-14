@AGENTS.md

## Claude Code

- **Cloudflare resources**: ids, API paths and MCP call limits are in the `cloudflare-ops` skill.
- When asked to "merge when green", merge each PR as soon as its checks pass. Wait without polling: run `gh pr checks --watch` in the background, or use a scheduled check-in or PR auto-fix. Do not end the session with green-pending PRs unmerged without telling the user what is left.
