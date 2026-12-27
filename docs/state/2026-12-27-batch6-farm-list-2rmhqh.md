# Farm list

- **Done:** Farm list (finish plan, batch 6) | `claude/batch6-farm-list-2rmhqh` | `/dashboard` lists the ten sourced strategies in rank order, each with its tier, what to run (Basic and Pro) and its tier lists.
- **Now:** Farm is in the phone More sheet, the footer, search, the sitemap, the 404 page, the companion and About the data. It has its own switch, `FARM_LIST_PUBLIC` in `lib/farmAvailability.ts`; `FARM_PUBLIC` stays false, so the planner, Quick Picks, bosses and meta builds stay hidden. The header keeps its five links and Home its four cards. The ten rows' texts now rest only on their tier-list reasons, the confirmed values in `tablets-1.0.json` and the confirmed Expedition stacking; the 0.5.5 text is gone, and an Irradiated Tablet adds 1 map modifier.
  The header menu's what-changed list loads when the menu opens, which takes the changelog out of every page's first load.
- **Open:** item 5 keeps only its planner half, which waits for item 4. The investment and risk ratings have no 1.0 source, so the list leaves them out; source them before the planner returns.
