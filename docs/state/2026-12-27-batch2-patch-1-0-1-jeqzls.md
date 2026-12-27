# Patch 1.0.1 check

- **Done:** Patch 1.0.1 | `claude/batch2-patch-1-0-1-jeqzls` | freshness check reads PoE2DB (home page → newest `Version_*` page → newest hotfix); Armaments of Evil and On the Wind show their 1.0.1 options on the Atlas map; the 1.0.1 panel rows cite GGG's notes; `CHECKED_GAME` is 1.0.1 Hotfix 5.
- **Now:** the header and About the data say "checked 1.0.1" (Hotfix 5, 2026-12-27). Secrets of the Ancients keeps its 1.0 text on purpose: Hotfix 5 turned its new Restricted Room effect off until GGG brings it back.
- **Open:** closes item 1 (freshness) and the "1.0.1 Atlas node text" note. New: when GGG re-enables Secrets of the Ancients' effect, add it to `atlas-tree-patches.json` and the 1.0.1 panel. The two new Atlas lines use the patch notes' wording; replace them with the in-game lines once a source shows them. The freshness check's live read of PoE2DB from GitHub's runners is untested until its next run.
