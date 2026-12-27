import type { FarmingStrategy } from "@/lib/types";
import { newestPatch } from "@/lib/patch";
import { patchSource, strategySource, tierList10Source } from "./sourceMeta";

export const farmingStrategies: FarmingStrategy[] = [
  {
    id: "abyss-amanamu",
    name: "Omen Abyss — Omen of Light (Amanamu)",
    tier: "S",
    mechanics: ["abyss"],
    summary: "S tier in 1.0 and the easiest low-investment loop, run with Abyss Tablets.",
    atlasSetup:
      "Run Abyss Tablets. In 1.0 an Abyss Tablet can add 2 to 3 Rare monsters per Abyss, 20 to 30% increased Abyss monsters, 1 more Abyss, or a 10 to 20% increased chance that an Abyss leads to an Abyssal Depths. The Abyss sub-tree's 1.0 keystone is Shadow of Undeath.",
    investment: "low",
    expectedReturn: "Omens of Light.",
    risk: "low",
    leagueStartViable: true,
    lateGameViable: true,
    rank: 2,
    source: tierList10Source(["S6", "S8"], "S tier in 1.0 and the easiest low-investment loop."),
  },
  {
    id: "expedition-runes-of-aldur",
    name: "Expedition",
    tier: "S",
    mechanics: ["expedition"],
    summary: "First on the 1.0 tier lists, for Grand Expedition currency chests and Logbooks.",
    atlasSetup:
      "Tablet stacking (two 1.0 guides agree): 1 tablet = 1 Expedition, 2 = +1 Verisium Remnant and +35% density, 3 = +1 Expedition, 4 = +1 Remnant and +35% density. In 1.0 tablets go in the Map Device, a 6-mod Waystone opens all 3 slots, and only a City map with History of the Precursors takes a 4th. An Expedition Tablet can add 25 to 35% increased Rare Expedition monsters or 15 to 25% increased Logbooks from Runic Monsters. An Irradiated Tablet's extra-modifier roll adds 1 additional random map modifier.",
    investment: "low",
    expectedReturn: "Currency from Grand Expedition chests, plus Logbooks.",
    risk: "high",
    leagueStartViable: true,
    lateGameViable: true,
    rank: 1,
    source: tierList10Source(["S6", "S7", "S8"], "Consensus #1 farm in 1.0 via Grand Expedition currency chests and Logbooks."),
  },
  {
    id: "breach-genesis-budget",
    name: "Breach Hiveblood (Genesis Tree)",
    tier: "B",
    mechanics: ["breach"],
    summary: "Run Breach Tablets for Hiveblood with the Genesis Tree. B tier in 1.0 because it clears maps slower.",
    atlasSetup:
      "Run Breach Tablets for Hiveblood and Wombgifts and grow the Genesis Tree. In 1.0 a Breach Tablet can add 30 to 60% increased Hiveblood or Wombgifts, or give Wombgifts a 10 to 30% chance to drop one level higher.",
    investment: "medium",
    expectedReturn: "Hiveblood, Wombgifts and catalysts.",
    risk: "medium",
    leagueStartViable: true,
    lateGameViable: true,
    rank: 5,
    source: tierList10Source(["S6", "S7", "S8"], "Down from S in 0.5.5 to B in 1.0 (slower map clear)."),
  },
  {
    id: "breach-delirium-200",
    name: "Breach + 200% Delirium",
    summary: "Breach density on top of heavy Delirium fog. A late, high-juice farm.",
    mechanics: ["breach", "delirium"],
    atlasSetup:
      "Stack Breach density with Grand Mirror 200% Delirium, Jado double-tablet.",
    investment: "high",
    expectedReturn: "Reported as a high ceiling in 0.5.x, before 0.5.5 capped Delirium pack count.",
    risk: "high",
    leagueStartViable: false,
    lateGameViable: true,
    rank: 11,
    source: strategySource({
      verified: "unverified",
      note: "0.5.5: Delirium monster pack count no longer scales past 100% Deliriousness, and Grand Mirror fog now spreads to exactly 10 maps (was 8-16). Returns reported at 200% predate this.",
    }),
  },
  {
    id: "ritual-city",
    name: "Ritual (Rite of the Nameless)",
    tier: "A",
    mechanics: ["ritual"],
    summary: "A tier in 1.0 for Rite of the Nameless and crafting Omens. Returns swing with Omen prices.",
    atlasSetup:
      "Run Ritual Tablets and chain Rite of the Nameless favours for crafting Omens. In 1.0 a Ritual Tablet can grant 18 to 30% increased Tribute, cut reroll or defer costs by 20 to 30%, or give favours a 35 to 70% increased chance to be Omens.",
    investment: "low",
    expectedReturn: "Crafting Omens and rare uniques. Returns swing with Omen prices.",
    risk: "medium",
    leagueStartViable: true,
    lateGameViable: true,
    rank: 4,
    source: tierList10Source(["S6", "S7", "S8"], "A tier in 1.0 for Rite of the Nameless and crafting omens."),
  },
  {
    id: "abyss-delirium-ritual-hybrid",
    name: "Abyss + Delirium + Ritual (0.5.4)",
    summary: "Stack three mechanics on a full Atlas tree. Expensive; for finished builds.",
    mechanics: ["abyss", "delirium", "ritual"],
    atlasSetup: "Full Atlas tree, 200% Delirium, +2 rare Abyss tablets.",
    investment: "high",
    expectedReturn: "Reported as strong in 0.5.4, before the 0.5.5 changes. No 1.0 return known.",
    risk: "high",
    leagueStartViable: false,
    lateGameViable: true,
    rank: 12,
    source: strategySource({
      verified: "unverified",
      note: "Not on Fubgun's 0.5.5 list. 0.5.5: Delirium monster pack count no longer scales past 100% Deliriousness, and the Invigorated Sacrifices bug that over-granted Ritual Tribute was fixed. Returns reported at the time predate both.",
    }),
  },
  {
    id: "vaal-temple-atziri",
    name: "Atziri's Temple (Vaal Temple)",
    tier: "C",
    summary: "Slow to set up, so C tier in 1.0. Run Temple Tablets to build toward Atziri.",
    mechanics: [],
    atlasSetup:
      "Slow to set up. In 1.0 a Temple Tablet can add 10 to 30% increased pack size around Vaal Beacons or a 25 to 50% increased chance that Beacons summon more monsters.",
    investment: "low",
    expectedReturn: "Loot from Atziri runs.",
    risk: "low",
    leagueStartViable: true,
    lateGameViable: true,
    rank: 10,
    source: tierList10Source(["S6", "S7"], "Newly ranked in 1.0: C on ConquestCapped (slow to set up), B on Maxroll."),
  },
  {
    id: "boss-rush-tablet-rush",
    name: "Boss Rush",
    tier: "A",
    summary: "Rush map bosses for fragments, boss uniques and Lineage Supports. Some boss maps fail on a death.",
    mechanics: [],
    atlasSetup:
      "Rush map bosses for fragments. Six boss maps fail on a death, so a safe build matters.",
    investment: "low",
    expectedReturn: "Fragments, boss uniques and Lineage Supports.",
    risk: "high",
    leagueStartViable: true,
    lateGameViable: true,
    rank: 3,
    source: tierList10Source(["S6", "S7"], "Promoted to A tier in 1.0 (fragments, boss uniques, Lineage Supports), though 6 maps fail on death."),
  },
  {
    id: "azmerian-wisps",
    name: "Azmerian Wisps",
    summary: "Built around the On the Wind keystone. Cheap to start.",
    mechanics: [],
    atlasSetup: "On the Wind keystone.",
    investment: "low",
    expectedReturn: "Weak as a main strategy; only reliable Talisman source.",
    risk: "low",
    leagueStartViable: false,
    lateGameViable: false,
    rank: 14,
    source: strategySource({
      verified: "unverified",
      note: "Layer onto another strategy — never run as your main loop. 0.5.5 disabled the Viridian Wildwood unique map (Wildwood now only via Sacred Blooms in Forbidden Rites) and made Azmeri Spirit release a chance scaling with the possessed monster's empowerment.",
    }),
  },
  {
    id: "forbidden-rites-ritual",
    name: "Forbidden Rites campaign Ritual + Sacred Blooms",
    mechanics: ["ritual"],
    summary: "Ended league (0.5.5): Rituals while levelling, then Sacred Blooms in maps for tougher, richer monsters.",
    atlasSetup:
      "Forbidden Rites league only, which ended on 2026-12-11. Every campaign area has a levelling-focused Ritual; twice per Act (once per Interlude) a cluster of boss Ritual Effigies chains each defeated boss into the next area's waves, ending in a Tribute spend on Uniques. In maps, Sacred Blooms from Ritual rewards add the Viridian Wildwood to a map cluster — collect Wisp trails, and monsters in that map area become stronger and more rewarding.",
    investment: "low",
    expectedReturn: "Never measured. The league ended on 2026-12-11.",
    risk: "medium",
    leagueStartViable: true,
    lateGameViable: true,
    rank: 13,
    source: patchSource({
      verified: "unverified",
      note: "Mechanics are from the 0.5.5 patch notes; no community return data yet.",
    }),
  },
  {
    id: "trial-of-chaos-soul-cores",
    name: "Trial of Chaos",
    tier: "B",
    mechanics: [],
    summary: "Run Inscribed Ultimatums. No Atlas progress needed, but a lost run loses its rewards.",
    atlasSetup:
      "Run Inscribed Ultimatums. No Atlas progress is needed, but a lost run loses its rewards.",
    investment: "low",
    expectedReturn: "Trial rewards with no Atlas progress needed.",
    risk: "high",
    leagueStartViable: false,
    lateGameViable: true,
    rank: 8,
    source: tierList10Source(["S6", "S7"], "Newly ranked in 1.0: B on ConquestCapped, C on Maxroll; no Atlas progress needed, but a lost run loses the rewards."),
  },
  {
    id: "delirium-lineage-rush",
    name: "Delirium",
    tier: "B",
    mechanics: ["delirium"],
    summary: "Run Delirium Tablets for Liquid Emotions and Simulacrum Splinters, a crowded market in 1.0.",
    atlasSetup:
      "Run Delirium Tablets. In 1.0 a Delirium Tablet can raise Simulacrum Splinter stack size by 15 to 30% or keep the fog 6 to 12 seconds longer.",
    investment: "medium",
    expectedReturn: "Liquid Emotions and Simulacrum Splinters.",
    risk: "high",
    leagueStartViable: true,
    lateGameViable: true,
    rank: 6,
    source: tierList10Source(["S6", "S7"], "Down from S in 0.5.5 to B in 1.0 (crowded Liquid Emotion and Splinter market)."),
  },
  {
    id: "breach-rares",
    name: "Breach rares",
    tier: "B",
    mechanics: ["breach"],
    summary: "Breach Tablets with extra-rare modifiers, for Rare-monster loot.",
    atlasSetup:
      "Run Breach Tablets that add Rare monsters: in 1.0 each can make Unstable Breaches spawn 1 to 2 more Rare monsters when stabilised.",
    investment: "medium",
    expectedReturn: "Loot from extra Rare monsters.",
    risk: "medium",
    leagueStartViable: true,
    lateGameViable: true,
    rank: 7,
    source: tierList10Source(["S7", "S6"], "Down from A in 0.5.5 to B in 1.0."),
  },
  {
    id: "currency-abyss-hardwell",
    name: "Currency Abyss (Ulaman)",
    tier: "C",
    mechanics: ["abyss"],
    summary: "Ulaman currency coffers are easy early, but Omen Abyss outscales them.",
    atlasSetup:
      "Item Rarity Atlas focus for Ulaman's currency coffers. One-mod tablets are fine, with no real tablet investment.",
    investment: "low",
    expectedReturn: "Currency coffers early in the league. It doesn't scale.",
    risk: "low",
    leagueStartViable: true,
    lateGameViable: false,
    rank: 9,
    source: tierList10Source(["S7", "S8"], "C tier in 1.0: Ulaman currency coffers stay easy early but Omen Abyss outscales them."),
  },
];

/**
 * The public ranked list (`FARM_LIST_PUBLIC`): rows with a 1.0 tier from two or more dated tier lists, best first.
 * The four rows without a 1.0 source stay out, and so does the planner.
 */
export const rankedStrategies: FarmingStrategy[] = farmingStrategies
  .filter((s) => s.tier && s.source.verified === "confirmed")
  .sort((a, b) => a.rank - b.rank);

/**
 * The patch the tier ranks were sourced on: the newest `asOfPatch` among the ranked rows (B1). Deliberately not
 * CURRENT_PATCH or LIVE_PATCH: bumping the game patch must not relabel an old ranking as current, and re-sourcing a
 * row's tier (with its new source) moves this label with it.
 */
export const TIER_LIST_PATCH: string =
  newestPatch(farmingStrategies.filter((s) => s.tier)) ?? newestPatch(farmingStrategies) ?? "unknown";
