# Working with Claude

For Addy.

- **One goal per session.** Start a new session for the next one.
- **Plan mode** for work that touches both `packages/core` and `apps/web`: read the plan, then approve it.

## Start template

```
Goal:
Done when: (something Claude can check: a test, a number, what a page shows at 390 px)
Don't touch: anything not named stays as it was
Merge: yes when ci-gate is green | no, leave as draft
```

- Type the merge yes in the chat that merges. One given in another chat gets blocked.
- Attach the screenshot instead of describing it.
- Name the thing in a follow-up: "fix the merge conflict on #176", not "fix".
- For design work, ask up front for a fresh subagent to critique the first version, then one more pass.
- After a model change, run `/doctor prompt-audit` in Claude Code. It proposes cuts to these instructions and changes nothing until you approve.

## Picking work

- `npm run handoff` (or a new session's first lines) shows what is open. Say "continue" to get it in chat.
- To start something, name the issue, or add the `ready-for-agent` label to it.
- Lessons Claude saved are in `.claude/rules/learned-*.md`. After 30 days the ones no test covers are listed for you to keep or drop.

## Claude Code Project instructions to paste

Only if you use a Project for this repo. In the Project: settings → General → instructions.

```
Follow the handoff skill in this repo. Hooks don't run in Project threads, so do its steps yourself: `npm run handoff` first, `npm run handoff -- check` before you stop.
One GitHub issue per thread, one branch and one draft PR for it. Name the issue in the thread's title.
At most two threads at once, and never two that touch the same files. Check the open PRs' files first.
Only start issues labelled ready-for-agent, or what I name.
Never merge, and never mark a PR ready, without my yes in that thread.
Don't keep status, plans or open work in Project memory: they go in the PR's Handoff and in GitHub issues.
```

## Personal preference to paste

In claude.ai, Settings → personal preferences:

```
Give me your findings first, as normal text, and only then ask me a question: a popup can appear before I have seen them.
```
