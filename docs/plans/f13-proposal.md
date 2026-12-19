# F13 Proposal: 1.0 Class Starters & Farm Strategy Re-Rank

**Status:** Awaiting owner approval of the proposal.  
**Prepared:** 2026-12-18 (UTC) · **Target patch:** `1.0` (`Conquerors of Wraeclast`, live 2026-12-11; hotfix `1.0.0c` 2026-12-17).  
**Scope:** `apps/web/src/data/startClasses.ts`, `apps/web/src/data/strategies.ts` (which drives `TIER_LIST_PATCH` → `farmCardDesc` in `apps/web/src/lib/patch.ts:99`), and `apps/web/src/data/sourceMeta.ts`.  
**Out of scope:** `apps/web/src/data/starterBuilds.ts` (`/builds` is already complete in PR #95 and untouched here).

> **Note on rough ranks:** Per owner guidance (2026-12-18), rough 1.0 tiers/ranks backed by dated 1.0 sources are used below. Rows without a direct 1.0 source are explicitly flagged and will stay un-bumped (`0.5.x`) or be retired as directed by the owner.
>
> **Owner decision — source mix:** Section 1 currently mixes community/reference sites (**S3** Mobalytics, **S7** Maxroll, **S10** poe2k/Steam) with third-party RMT/boosting/marketplace sites (**S1** TimeSaver.gg, **S2/S4/S5/S6** ConquestCapped, **S8** PlayerAuctions, **S9** MMOEXP). Confirm whether RMT/boosting sites should be replaced with community/ladder sources before applying changes to `src/data/`.

---

## 1. Sources Used (All Fetched 2026-12-18 UTC)

| ID | Source | Published / Snapshot | URL | Fetch Date (UTC) |
| --- | --- | --- | --- | --- |
| **S1** | TimeSaver.gg — PoE 2 1.0 Experience Ladder Tier List (Top 1,000 Conquerors of Wraeclast characters) | 2026-12-17 (Patch 1.0.0c) | https://timesaver.gg/guides/poe-2/tier-list | 2026-12-18 |
| **S2** | ConquestCapped — PoE 2 Class & Ascendancy Tier List for 1.0 (aggregates Fubgun, Mobalytics, Maxroll) | 2026-12-12 | https://conquestcapped.com/guides/path-of-exile-2/class-tier-list/ | 2026-12-18 |
| **S3** | Mobalytics — PoE 2 1.0 League Starter Tier List | 2026-12 (1.0 launch) | https://mobalytics.gg/poe-2/tier-list | 2026-12-18 |
| **S4** | ConquestCapped — PoE 2 1.0 League Starter Tier List | 2026-12-11 | https://conquestcapped.com/guides/path-of-exile-2/starter-tier-list/ | 2026-12-18 |
| **S5** | ConquestCapped — Infiltrator & Assassin Ascendancy Guides (1.0) | 2026-12-10 | https://conquestcapped.com/guides/path-of-exile-2/infiltrator-ascendancy/ ; https://conquestcapped.com/guides/path-of-exile-2/assassin-ascendancy/ | 2026-12-18 |
| **S6** | ConquestCapped — PoE 2 Farming Tier List (1.0) | 2026-12-12 | https://conquestcapped.com/guides/path-of-exile-2/farming-tier-list/ | 2026-12-18 |
| **S7** | Maxroll — Endgame Farming Tier List for PoE 2 Conquerors of Wraeclast 1.0 (BawLoch) | 2026-12-17 | https://maxroll.gg/poe2/tierlists/endgame-farming-tier-list | 2026-12-18 |
| **S8** | PlayerAuctions — Path of Exile 2 (1.0.0c) Best Currency Farming Guide | 2026-12-17 | https://www.playerauctions.com/path-of-exile-2-guide/tips-guides/best-currency-farming-guide/ | 2026-12-18 |
| **S9** | MMOEXP — PoE 2 1.0 Currency Farming Guide | 2026-12-11 | https://www.mmoexp.com/News/poe2-1-0-currency-farming-guide-best-methods-atlas-strategies-trading-tips.html | 2026-12-18 |
| **S10** | poe2k Patch Notes & Hotfixes (1.0 / 0.5.5 Forbidden Rites) + Steam Forbidden Rites FAQ | 2026-12-11 / 2026-08-30 | https://poe2k.com/db/patch-notes ; https://store.steampowered.com/news/app/2694490/view/686389356312658547 | 2026-12-18 |

---

## 2. Class Starters (`apps/web/src/data/startClasses.ts`)

Currently, Duelist and Shadow carry `asOfPatch: "1.0"` play-style/ascendancy rows without starter ranks, and the 8 early-access classes carry `asOfPatch: "0.5"` general archetypes. Proposed 1.0 starter ranking across all 10 classes (with Duelist and Shadow highlighted):

> **Schema note (`StartClass`):** `apps/web/src/data/startClasses.ts` (`StartClass`, lines 10–20) currently has **no** rank or tier field — only `id`, `name`, `playStyle`, `newIn`, `ascendancies`, and `source`. Before applying this proposal, confirm whether to extend `StartClass` with an optional tier/rank field or keep ranks out of `startClasses.ts`.

| Class | Current `asOfPatch` | Proposed 1.0 Rank | One-Line Reason | Sources (URL & UTC Fetch Date) |
| --- | --- | --- | --- | --- |
| **Mercenary** | `0.5` | **S** (Tactician S, Gemling S/A, Witchhunter C) | Crossbows lead 1.0; Tactician (14.5% of top 1,000, 19 in top 100) and Gemling Legionnaire (5.8%) are S-tier starters on Mobalytics and ConquestCapped. | [S1](https://timesaver.gg/guides/poe-2/tier-list) (2026-12-18), [S2](https://conquestcapped.com/guides/path-of-exile-2/class-tier-list/) (2026-12-18), [S3](https://mobalytics.gg/poe-2/tier-list) (2026-12-18) |
| **Monk** | `0.5` | **S** (Acolyte of Chayula S, Martial Artist S/B, Invoker C) | Acolyte of Chayula (13.8% of top 1,000) and Martial Artist (2.9%) are S-tier on Mobalytics and ConquestCapped, while Invoker lags in campaign. | [S1](https://timesaver.gg/guides/poe-2/tier-list) (2026-12-18), [S2](https://conquestcapped.com/guides/path-of-exile-2/class-tier-list/) (2026-12-18), [S3](https://mobalytics.gg/poe-2/tier-list) (2026-12-18) |
| **Ranger** | `0.5` | **A** (Pathfinder S/A, Deadeye A) | Pathfinder (8.6% ladder share, top day-one crossbow pick) and Deadeye (3.6%, bows/crossbows) are fast, reliable starters across all three sources. | [S1](https://timesaver.gg/guides/poe-2/tier-list) (2026-12-18), [S2](https://conquestcapped.com/guides/path-of-exile-2/class-tier-list/) (2026-12-18), [S3](https://mobalytics.gg/poe-2/tier-list) (2026-12-18) |
| **Shadow** *(new in 1.0)* | `1.0` | **A** (Infiltrator **S**, Assassin **B**) | Infiltrator traps/daggers are S-tier on Mobalytics and ConquestCapped (2.1% top-1,000 share), while Assassin (0.6%) is B-tier and still settling. | [S1](https://timesaver.gg/guides/poe-2/tier-list) (2026-12-18), [S2](https://conquestcapped.com/guides/path-of-exile-2/class-tier-list/) (2026-12-18), [S5](https://conquestcapped.com/guides/path-of-exile-2/infiltrator-ascendancy/) (2026-12-18) |
| **Duelist** *(new in 1.0)* | `1.0` | **A** (Master at Arms **S/B**, Knight **C/B**) | Master at Arms (Cyclone/Charged Slash) is S-tier on Mobalytics and ConquestCapped (1.6% ladder share), while Knight (1.3%) is C-tier on ConquestCapped and harder for new players. | [S1](https://timesaver.gg/guides/poe-2/tier-list) (2026-12-18), [S2](https://conquestcapped.com/guides/path-of-exile-2/class-tier-list/) (2026-12-18), [S3](https://mobalytics.gg/poe-2/tier-list) (2026-12-18) |
| **Huntress** | `0.5` | **A** (Ritualist S ladder / C starter, Amazon A, Spirit Walker A) | Ritualist leads the top-1,000 experience ladder (18.3%) as an endgame scaler; Amazon and Spirit Walker (moved here from Druid — Spirit Walker is Huntress's third ascendancy) are A-tier starters (verify before promoting any row to S). | [S1](https://timesaver.gg/guides/poe-2/tier-list) (2026-12-18), [S2](https://conquestcapped.com/guides/path-of-exile-2/class-tier-list/) (2026-12-18), [S3](https://mobalytics.gg/poe-2/tier-list) (2026-12-18) |
| **Warrior** | `0.5` | **A** (Titan A/S, Warbringer A, Smith of Kitava C) | Mace/Warrior buffs and jewel-socket changes lift Titan (8.4% ladder share) and Warbringer (1.2%; prior `S` rating removed as unsupported) as starters; Smith of Kitava (0.7%) sits at C. | [S1](https://timesaver.gg/guides/poe-2/tier-list) (2026-12-18), [S2](https://conquestcapped.com/guides/path-of-exile-2/class-tier-list/) (2026-12-18), [S3](https://mobalytics.gg/poe-2/tier-list) (2026-12-18) |
| **Witch** | `0.5` | **A** (Lich A, Infernalist A/B, Blood Mage B–D/C disputed) | Lich holds 8.3% of the top-1,000 ladder (A-tier on TimeSaver and ConquestCapped), Infernalist (2.0%, 5 in top 100) scales hard with setup, and Blood Mage ranges down to D/C in some starter lists (verify against approved sources). | [S1](https://timesaver.gg/guides/poe-2/tier-list) (2026-12-18), [S2](https://conquestcapped.com/guides/path-of-exile-2/class-tier-list/) (2026-12-18), [S3](https://mobalytics.gg/poe-2/tier-list) (2026-12-18) |
| **Druid** | `0.5` | **B** (Shaman/Oracle low share; re-check without Spirit Walker) | Prior draft mistakenly listed Spirit Walker (a Huntress ascendancy) under Druid; Druid's remaining ascendancies have ~1.5% combined top-1,000 ladder share and need a fresh 1.0 starter check. | [S1](https://timesaver.gg/guides/poe-2/tier-list) (2026-12-18), [S2](https://conquestcapped.com/guides/path-of-exile-2/class-tier-list/) (2026-12-18), [S3](https://mobalytics.gg/poe-2/tier-list) (2026-12-18) |
| **Sorceress** | `0.5` | **B** (Stormweaver B, Disciple of Varashta B, Chronomancer C) | ConquestCapped rates Sorceress B-tier overall (Chronomancer C) and all three ascendancies total 1.9% of the top-1,000 ladder. | [S1](https://timesaver.gg/guides/poe-2/tier-list) (2026-12-18), [S2](https://conquestcapped.com/guides/path-of-exile-2/class-tier-list/) (2026-12-18) |

---

## 3. Farm Strategies (`apps/web/src/data/strategies.ts`)

`TIER_LIST_PATCH` (`apps/web/src/data/strategies.ts:254`) derives from `newestPatch(farmingStrategies.filter((s) => s.tier))`, which feeds `farmCardDesc(TIER_LIST_PATCH, LIVE_PATCH)` in `apps/web/src/lib/patch.ts:99`. Once approved and applied with `asOfPatch: "1.0"`, `TIER_LIST_PATCH` will automatically move from `"0.5.5"` to `"1.0"` and `farmCardDesc` will switch to `"What to farm in 1.0, and what each boss needs."`.

| ID | Strategy | Current (0.5.5) | Proposed 1.0 Tier & Rank | One-Line Reason | Sources (URL & UTC Fetch Date) |
| --- | --- | --- | --- | --- | --- |
| `expedition-runes-of-aldur` | Expedition | S (#1) | **S (#1)** | Consensus #1 farm in 1.0 (S-tier on ConquestCapped & Maxroll; #1 accessible on PlayerAuctions) via Grand Expedition currency chests and Logbooks. | [S6](https://conquestcapped.com/guides/path-of-exile-2/farming-tier-list/) (2026-12-18), [S7](https://maxroll.gg/poe2/tierlists/endgame-farming-tier-list) (2026-12-18), [S8](https://www.playerauctions.com/path-of-exile-2-guide/tips-guides/best-currency-farming-guide/) (2026-12-18) |
| `abyss-amanamu` | Omen Abyss — Omen of Light (Amanamu) | S (#2) | **S (#2)** | S-tier on ConquestCapped (Omen of Light ~3.2 Div, Abyssal Echoes ~1.6 Div) and #2 accessible farm on PlayerAuctions; easiest low-investment loop. | [S6](https://conquestcapped.com/guides/path-of-exile-2/farming-tier-list/) (2026-12-18), [S8](https://www.playerauctions.com/path-of-exile-2-guide/tips-guides/best-currency-farming-guide/) (2026-12-18) |
| `boss-rush-tablet-rush` | Boss Rush / Tablet Rush | Unranked (#11) | **A (#3)** | Promoted to A-tier in 1.0 on ConquestCapped (fragments, boss uniques, Lineage Supports) and Maxroll (Citadel Hunting A, Tablet Farming B). | [S6](https://conquestcapped.com/guides/path-of-exile-2/farming-tier-list/) (2026-12-18), [S7](https://maxroll.gg/poe2/tierlists/endgame-farming-tier-list) (2026-12-18) |
| `ritual-city` | Ritual (City) | A (#6) | **A (#4)** | A-tier on both ConquestCapped (Rite of the Nameless, crafting omens ~2–19 Div) and Maxroll, and #4 endgame challenge farm on PlayerAuctions. | [S6](https://conquestcapped.com/guides/path-of-exile-2/farming-tier-list/) (2026-12-18), [S7](https://maxroll.gg/poe2/tierlists/endgame-farming-tier-list) (2026-12-18), [S8](https://www.playerauctions.com/path-of-exile-2-guide/tips-guides/best-currency-farming-guide/) (2026-12-18) |
| `breach-genesis-budget` | Breach Hiveblood (Genesis Tree) | S (#3) | **B (#5)** | Drops from 0.5.5 S to 1.0 B-tier on ConquestCapped (slower map clear) and #5 balanced farm on PlayerAuctions (Maxroll ranks Breach Gold Farming A, Rares B). | [S6](https://conquestcapped.com/guides/path-of-exile-2/farming-tier-list/) (2026-12-18), [S7](https://maxroll.gg/poe2/tierlists/endgame-farming-tier-list) (2026-12-18), [S8](https://www.playerauctions.com/path-of-exile-2-guide/tips-guides/best-currency-farming-guide/) (2026-12-18) |
| `delirium-lineage-rush` | Delirium / Lineage rush | S (#4) | **B (#6)** | Drops from 0.5.5 S to 1.0 B-tier on both ConquestCapped (crowded Liquid Emotions/Splinters market) and Maxroll (`Delirium Boss Rush` B). | [S6](https://conquestcapped.com/guides/path-of-exile-2/farming-tier-list/) (2026-12-18), [S7](https://maxroll.gg/poe2/tierlists/endgame-farming-tier-list) (2026-12-18) |
| `breach-rares` | Breach rares | A (#5) | **B (#7)** | Drops from 0.5.5 A to 1.0 B-tier on Maxroll (`Breach Rare Monster Farming` B) and ConquestCapped (Breach overall B). | [S7](https://maxroll.gg/poe2/tierlists/endgame-farming-tier-list) (2026-12-18), [S6](https://conquestcapped.com/guides/path-of-exile-2/farming-tier-list/) (2026-12-18) |
| `trial-of-chaos-soul-cores` | Trial of Chaos (Soul Cores) | Unranked (#13) | **B (#8)** | Newly ranked in 1.0: B-tier on ConquestCapped (rewards with no Atlas progress needed; lost run loses rewards) and C-tier on Maxroll. | [S6](https://conquestcapped.com/guides/path-of-exile-2/farming-tier-list/) (2026-12-18), [S7](https://maxroll.gg/poe2/tierlists/endgame-farming-tier-list) (2026-12-18) |
| `currency-abyss-hardwell` | Currency Abyss / Hardwell (Ulaman) | B (#7) | **C (#9)** | Maxroll ranks `Abyssal Chest Farming` C-tier in 1.0; PlayerAuctions notes Ulaman Currency Coffers stay accessible early but are outscaled by Omen Abyss. | [S7](https://maxroll.gg/poe2/tierlists/endgame-farming-tier-list) (2026-12-18), [S8](https://www.playerauctions.com/path-of-exile-2-guide/tips-guides/best-currency-farming-guide/) (2026-12-18) |
| `vaal-temple-atziri` | Vaal Temple → Atziri | Unranked (#10) | **C (#10)** | Newly ranked in 1.0: C-tier on ConquestCapped (`Atziri's Temple`, slow to set up and knowledge-heavy) and B-tier on Maxroll (`Atziri Boss Rush`). | [S6](https://conquestcapped.com/guides/path-of-exile-2/farming-tier-list/) (2026-12-18), [S7](https://maxroll.gg/poe2/tierlists/endgame-farming-tier-list) (2026-12-18) |
| `breach-delirium-200` | Breach + 200% Delirium | Unranked (#8) | **Unranked — FLAGGED (#11)** | No 1.0 tier list ranks a Breach + 200% Delirium hybrid specifically (PlayerAuctions covers standalone 200% Delirium; Maxroll ranks `200% Deli Abyss` A). Keep at `0.5.4b` unverified. | **No direct 1.0 source** (partial context: [S7](https://maxroll.gg/poe2/tierlists/endgame-farming-tier-list), [S8](https://www.playerauctions.com/path-of-exile-2-guide/tips-guides/best-currency-farming-guide/), 2026-12-18) |
| `abyss-delirium-ritual-hybrid` | Abyss + Delirium + Ritual (0.5.4) | Unranked (#9) | **Unranked — FLAGGED (#12)** | No 1.0 source ranks this 0.5.4 three-mechanic hybrid (Maxroll ranks 2-mechanic `200% Deli Abyss` A without Ritual). Keep at `0.5.4b` unverified. | **No direct 1.0 source** (partial context: [S7](https://maxroll.gg/poe2/tierlists/endgame-farming-tier-list), 2026-12-18) |
| `forbidden-rites-ritual` | Forbidden Rites campaign Ritual + Sacred Blooms | Unranked (#12) | **Retired — FLAGGED (#13)** | Forbidden Rites was the 0.5.5 event league (Sept 4 – Dec 11, 2026) and ended when 1.0 `Conquerors of Wraeclast` launched; recommend retiring/archiving or flagging as legacy 0.5.5. | [S10](https://poe2k.com/db/patch-notes) (2026-12-18), [Steam FAQ](https://store.steampowered.com/news/app/2694490/view/686389356312658547) (2026-12-18) |
| `azmerian-wisps` | Azmerian Wisps | Unranked (#14) | **Unranked — FLAGGED (#14)** | No 1.0 farming tier list ranks Azmerian Wisps as a standalone farming strategy. Keep at `0.5.4b` unverified. | **No direct 1.0 source** |

### Optional New 1.0 Rows (for Owner Decision)
Not currently in `strategies.ts`, but prominently ranked in 1.0 sources:
1. **Trial of the Sekhemas** — **A-tier** on Maxroll ([S7](https://maxroll.gg/poe2/tierlists/endgame-farming-tier-list)) and **B-tier** on ConquestCapped ([S6](https://conquestcapped.com/guides/path-of-exile-2/farming-tier-list/)).
2. **Conquerors of Wraeclast (Castle & Treasury)** — 1.0 league mechanic covered by MMOEXP ([S9](https://www.mmoexp.com/News/poe2-1-0-currency-farming-guide-best-methods-atlas-strategies-trading-tips.html)) with troop gold costs halved in `1.0.0c` ([S10](https://poe2k.com/db/patch-notes)).

---

## 4. Planned Follow-Up After Owner Approval

Once approved, the follow-up commit on this branch will:
1. Add 1.0 ranking source helpers/metadata in `apps/web/src/data/sourceMeta.ts`.
2. Update `apps/web/src/data/startClasses.ts` (`asOfPatch: "1.0"` on all approved class rows, adding Duelist/Shadow and EA starter ranks per owner feedback).
3. Update `apps/web/src/data/strategies.ts` (`tier`, `rank`, `source` with `asOfPatch: "1.0"` on sourced rows; leave flagged rows at `0.5.x` or retire `forbidden-rites-ritual` per owner feedback).
4. Update affected unit and e2e expectations (`apps/web/test/patchLabelling.test.ts`, `apps/web/test/oneZeroMechanics.test.ts`, `apps/web/test/content.test.ts`, and any `apps/web/e2e/` specs asserting `TIER_LIST_PATCH` or `startClasses`).
