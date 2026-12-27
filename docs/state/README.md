# State fragments

A PR records its changes to [STATE.md](../../STATE.md) here, in its own new file, so that open PRs don't conflict. Read `STATE.md` and these files together: a fragment is newer.

## Name

`YYYY-MM-DD-<branch name without claude/>.md`, for example `2026-12-26-workflow-setup-14.md`. One file per PR. Don't edit another PR's file.

## Contents

Only the parts that apply, short and plain:

```
# <title>

- **Done:** one Done-table row: batch name, PR or branch, what it did.
- **Now:** what changed about the live site.
- **Open:** items added, changed or closed (give the STATE.md number).
- **Settled:** new decisions, with who decided and the date.
- **My steps:** things only Addy can do, added or finished.
```

## Folding

- **Who:** the coordinating session, or any session Addy asks.
- **When:** there are five or more fragments, or Addy asks, or a plan finishes.
- **How:** one docs-only PR that moves each fragment into `STATE.md` (oldest first), keeps the last five Done rows and deletes the folded files. Only this PR, or a cleanup of `STATE.md` itself, edits `STATE.md`.
