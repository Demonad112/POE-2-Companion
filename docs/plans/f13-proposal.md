# 1.0 starter and farm ranks: sources

The evidence behind the ranks on `/start` and the Farm tiers (F13). Applied in #105 on 2026-12-19. Ids S1 to S8 are the keys of `TIER_LISTS_10` in `apps/web/src/data/sourceMeta.ts`; S9 and S10 are used only here. Per-row reasons are in git history (#102, #104).

Ranks are rough. Bump a row's `asOfPatch` only with a dated source for that patch.

## 1. Sources (all fetched 2026-12-18 UTC)

| ID | Source | Published | URL |
|---|---|---|---|
| S1 | TimeSaver.gg, top 1,000 experience ladder tier list | 2026-12-17, 1.0.0c | https://timesaver.gg/guides/poe-2/tier-list |
| S2 | ConquestCapped, class and ascendancy tier list | 2026-12-12 | https://conquestcapped.com/guides/path-of-exile-2/class-tier-list/ |
| S3 | Mobalytics, league starter tier list | 2026-12, 1.0 launch | https://mobalytics.gg/poe-2/tier-list |
| S5 | ConquestCapped, Infiltrator guide | 2026-12-10 | https://conquestcapped.com/guides/path-of-exile-2/infiltrator-ascendancy/ |
| S6 | ConquestCapped, farming tier list | 2026-12-12 | https://conquestcapped.com/guides/path-of-exile-2/farming-tier-list/ |
| S7 | Maxroll, endgame farming tier list | 2026-12-17 | https://maxroll.gg/poe2/tierlists/endgame-farming-tier-list |
| S8 | PlayerAuctions, currency farming guide | 2026-12-17 | https://www.playerauctions.com/path-of-exile-2-guide/tips-guides/best-currency-farming-guide/ |
| S9 | MMOEXP, currency farming guide | 2026-12-11 | https://www.mmoexp.com/News/poe2-1-0-currency-farming-guide-best-methods-atlas-strategies-trading-tips.html |
| S10 | poe2k patch notes; Steam Forbidden Rites FAQ | 2026-12-11; 2026-08-30 | https://poe2k.com/db/patch-notes ; https://store.steampowered.com/news/app/2694490/view/686389356312658547 |

## 2. Class starters

The site differs from this table on Druid, Huntress, Warrior and Witch: STATE.md item 3.

| Class | Rank | Ascendancies | Sources |
|---|---|---|---|
| Mercenary | S | Tactician S, Gemling S/A, Witchhunter C | S1, S2, S3 |
| Monk | S | Acolyte of Chayula S, Martial Artist S/B, Invoker C | S1, S2, S3 |
| Ranger | A | Pathfinder S/A, Deadeye A | S1, S2, S3 |
| Shadow | A | Infiltrator S, Assassin B | S1, S2, S5 |
| Duelist | A | Master at Arms S/B, Knight C/B | S1, S2, S3 |
| Huntress | A | Ritualist S on the ladder and C as a starter, Amazon A, Spirit Walker A/S | S1, S2, S3 |
| Warrior | A | Titan A/S, Warbringer A, Smith of Kitava C | S1, S2, S3 |
| Witch | A | Lich A, Infernalist A/B, Blood Mage B on the ladder and D/C as a starter | S1, S2, S3 |
| Druid | B | Shaman and Oracle, 0.6% of the ladder together | S1, S2, S3 |
| Sorceress | B | Stormweaver B, Disciple of Varashta B, Chronomancer C | S1, S2 |

## 3. Farm strategies

| # | ID | Tier | Sources |
|---|---|---|---|
| 1 | `expedition-runes-of-aldur` | S | S6, S7, S8 |
| 2 | `abyss-amanamu` | S | S6, S8 |
| 3 | `boss-rush-tablet-rush` | A | S6, S7 |
| 4 | `ritual-city` | A | S6, S7, S8 |
| 5 | `breach-genesis-budget` | B | S6, S7, S8 |
| 6 | `delirium-lineage-rush` | B | S6, S7 |
| 7 | `breach-rares` | B | S7, S6 |
| 8 | `trial-of-chaos-soul-cores` | B | S6, S7 |
| 9 | `currency-abyss-hardwell` | C | S7, S8 |
| 10 | `vaal-temple-atziri` | C | S6, S7 |

**Unranked, no direct 1.0 source:** `breach-delirium-200`, `abyss-delirium-ritual-hybrid`, `azmerian-wisps`, and `forbidden-rites-ritual`, whose event league ended on 2026-12-11 (S10). They keep their 0.5.x sources.

**Ranked in 1.0 but not on the site:** Trial of the Sekhemas (A on S7, B on S6), and Conquerors Castle & Treasury (S9; troop Gold costs halved in 1.0.0c, S10).
