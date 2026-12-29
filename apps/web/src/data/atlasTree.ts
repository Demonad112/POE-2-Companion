import type { AtlasCluster, MemoryFork } from "@/lib/types";
import {
  atlasSource,
  patchSource,
  strategySource,
  video05Source,
} from "./sourceMeta";

const TREE_1_0_NOTE =
  "Verified against the 1.0 Atlas tree (https://poe2db.tw/data/atlas-skill-tree/1.0/data_us.json, fetched 2026-12-18).";

/**
 * `order` is the recommended allocation sequence within a cluster's `group`,
 * NOT a spatial/pixel position — no real node-graph coordinates exist in the
 * source material (the Mobalytics interactive tree-planner pages this guide
 * draws on didn't extract as structured data, only their written notes did).
 */
export const atlasClusters: AtlasCluster[] = [
  // --- Main-path sequencing: early sustain & tablet-unlock block ---
  {
    id: "cluster-trapped-subordinate",
    treeNodes: ["Edict's Aftermath"],
    name: "Edict's Aftermath",
    order: 1,
    group: "early-progression",
    description:
      "Start-ring Essence opener (+300% Essence chance, +15% chance for an additional Essence).",
    descriptionPro:
      "Start-ring Essence opener (+300% Essence chance, +15% chance for an additional Essence). Replaces 0.5.5's Trapped Subordinate, which was removed in the 1.0 75-point Atlas overhaul.",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "cluster-pathkeepers",
    treeNodes: ["Eons of Escalation"],
    name: "Eons of Escalation",
    order: 2,
    group: "early-progression",
    description:
      "+10% Waystone quantity from Map Bosses, 1 duplicated Rare per area, and +10% Rarity from Tablets.",
    descriptionPro:
      "+10% Waystone quantity from Map Bosses, 1 duplicated Rare per area, and +10% Rarity from Tablets. Replaces 0.5.5's Pathkeepers (removed in 1.0).",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "cluster-eons-of-domination",
    treeNodes: ["Eons of Domination"],
    name: "Eons of Domination",
    order: 3,
    group: "early-progression",
    description:
      "Unlocks Overseer Precursor Tablet drops from Powerful Map Bosses (+10% Waystone quantity, +20% boss Rarity) — slot on any map node without a powerful boss to push Waystone tiers.",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "cluster-valuable-paths",
    treeNodes: ["Mutating Monsters"],
    name: "Mutating Monsters",
    order: 4,
    group: "early-progression",
    description:
      "+10% Waystone quantity from Map Bosses and +1 maximum Monster Modifier on Rare Monsters.",
    descriptionPro:
      "+10% Waystone quantity from Map Bosses and +1 maximum Monster Modifier on Rare Monsters. Replaces 0.5.5's Valuable Paths (removed in 1.0).",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "cluster-chosen-path-essences",
    treeNodes: ["The Chosen Path"],
    name: "The Chosen Path: Essences",
    order: 5,
    group: "early-progression",
    description: "300% increased chance of your selected content type (Essences by default).",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "cluster-journey-ahead-effectiveness",
    treeNodes: ["The Journey Ahead"],
    name: "The Journey Ahead: Effectiveness",
    order: 6,
    group: "early-progression",
    description:
      "Monster Effectiveness node (+25% Effectiveness, or choose +10% Pack Size / Rarity) — scales all non-deterministic drops but makes monsters stronger. Take it by default unless your character can't handle the difficulty jump.",
    killGated: false,
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "cluster-archaeological-interest",
    treeNodes: ["Adaptive Biology"],
    name: "Adaptive Biology",
    order: 7,
    group: "early-progression",
    description:
      "+10% Waystone quantity from Map Bosses and +1 maximum Monster Modifier on Rare Monsters.",
    descriptionPro:
      "+10% Waystone quantity from Map Bosses and +1 maximum Monster Modifier on Rare Monsters. Replaces 0.5.5's Archaeological Interest (removed in 1.0).",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "cluster-expanding-hordes",
    treeNodes: ["Nemesis Rising"],
    name: "Nemesis Rising",
    order: 8,
    group: "early-progression",
    description:
      "Rare-monster scaling choice (+25% Effectiveness of Rare Monsters or Rare Monsters have 50% increased chance of Monster Modifiers).",
    descriptionPro:
      "Rare-monster scaling choice (+25% Effectiveness of Rare Monsters or Rare Monsters have 50% increased chance of Monster Modifiers). Replaces 0.5.5's Expanding Hordes (removed in 1.0).",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "cluster-atop-the-world",
    treeNodes: ["Eons of Contamination"],
    name: "Eons of Contamination",
    order: 9,
    group: "early-progression",
    description:
      "Unlocks Irradiated Precursor Tablet drops (+10% Waystone quantity from Map Bosses, +5% Rarity per modifier on Magic monsters).",
    descriptionPro:
      "Unlocks Irradiated Precursor Tablet drops (+10% Waystone quantity from Map Bosses, +5% Rarity per modifier on Magic monsters). Replaces 0.5.5's Atop the World (removed in 1.0).",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },

  // --- Main-path sequencing: post-Arbiter / upper core tree ---
  {
    id: "cluster-reverse-transcription",
    treeNodes: ["Divine Power"],
    name: "Divine Power",
    order: 10,
    group: "early-progression",
    description:
      "Upgrades Tablets to Rare with +1 Maximum Modifier and 8% chance not to consume Tablet uses.",
    descriptionPro:
      "Upgrades Tablets to Rare with +1 Maximum Modifier and 8% chance not to consume Tablet uses. Replaces 0.5.5's Reverse Transcription (removed in 1.0).",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "cluster-rogue-exile",
    treeNodes: ["Fellow Outcasts", "Dressed in Fineries"],
    name: "Fellow Outcasts / Dressed in Fineries (Rogue Exile cluster)",
    order: 11,
    group: "early-progression",
    description:
      "1.0 Rogue Exile cluster (+300% Rogue Exile chance, extra Waystone drops, max sockets and Rarity).",
    descriptionPro:
      "1.0 Rogue Exile cluster (+300% Rogue Exile chance, extra Waystone drops, max sockets and Rarity). Replaces 0.5.5's Competing Explorers / Competitive Archaeology (removed in 1.0).",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "cluster-essence-corrupted-zone",
    name: "Essence nodes → corrupted-zone passives",
    order: 12,
    group: "early-progression",
    description: "Essence path into corrupted-zone passives (Cataclysm's Wake / Heart of Corruption in 1.0).",
    source: atlasSource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "cluster-magic-monster-cleansed-area",
    name: "Magic-monster path → cleansed-area passives",
    order: 13,
    group: "early-progression",
    description: "Magic-monster path (Evolving Throngs) into cleansed-area passives (Gift of the Cleansed / Healing the Land).",
    source: atlasSource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "cluster-mountain-mastery-tablets",
    treeNodes: ["Mountain Mastery"],
    name: "Mountain Mastery: Tablets",
    order: 14,
    group: "early-progression",
    description:
      "Mountain Biome choice (+60% Quantity of Tablets found, +60% Runes, or +8% Rarity) — scales tablet drops broadly.",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "cluster-fracturing-orbs",
    treeNodes: ["Healing the Land"],
    name: "Healing the Land (Fracturing Orbs)",
    order: 15,
    group: "early-progression",
    description:
      "Cleansed Areas contain 8 additional packs of Cleansed Monsters with a chance to drop Fracturing Orbs.",
    descriptionPro:
      "Cleansed Areas contain 8 additional packs of Cleansed Monsters with a chance to drop Fracturing Orbs. Replaces 0.5.5's Hidden Scars + From Distances Untold (removed in 1.0).",
    source: video05Source(["lsu7-ITJe_M@16:08", "jOU2zNgLxJ0@12:12"], {
      asOfPatch: "1.0",
      note: TREE_1_0_NOTE,
    }),
  },
  {
    id: "cluster-lineage-support-nodes",
    name: "Anomaly-map Lineage Support drop nodes",
    order: 16,
    group: "early-progression",
    description:
      "Chance for extra Lineage Support gems from anomaly maps (Forest Mastery in 1.0 also offers +60% Lineage Support chance). Allocate before running any anomaly map or Jado quest.",
    source: video05Source(["VSeDfybR3Cc@21:17", "lsu7-ITJe_M@17:08"], { verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "cluster-propagating-secrets",
    treeNodes: ["Patriarch's Power"],
    name: "Patriarch's Power (tablet scaling)",
    order: 17,
    group: "early-progression",
    description:
      "3% increased effect of Explicit Modifiers on your Waystones per Tablet affecting the map area.",
    descriptionPro:
      "3% increased effect of Explicit Modifiers on your Waystones per Tablet affecting the map area. Replaces 0.5.5's Propagating Secrets (removed in 1.0).",
    source: video05Source(["jOU2zNgLxJ0@11:27"], {
      asOfPatch: "1.0",
      note: TREE_1_0_NOTE,
    }),
  },

  // --- General / late-game clusters ---
  {
    id: "cluster-doryani-exploration",
    name: "Doryani's exploration branch",
    order: 1,
    group: "general",
    description:
      "Stitch the Flesh (+1 revive), Hidden Patterns, Remnants of the Greatness, then Map Irradiation or Volatile Connection. Path outward from a Fortress wall tower in one direction only, clearing corrupted nexuses for Doryani points, to find a Matriarch/Patriarch Hall pair outside the walls for the non-quest Origin Core.",
    source: video05Source(["VSeDfybR3Cc@22:18", "uMHfOL8sT6I@10:40"], { verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "cluster-generic-quantity-rarity",
    name: "Generic quantity/rarity/pack-size",
    order: 2,
    group: "general",
    description:
      "Remaining points once the Precursor Fortress is complete go here before finishing out mechanic sub-trees. Fubgun: search \"rare\" and \"tablet\" in the tree and take them all. Leave the city/middle-region nodes for last if you farm outside cities.",
    source: video05Source(["-R5KjDJQu9w@09:04", "-R5KjDJQu9w@08:19", "VSeDfybR3Cc@24:20"], { verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "cluster-closeout-sequencing",
    name: "Mechanic close-out order",
    order: 3,
    group: "general",
    description:
      "Recommended order: Ritual → Vaal Temple → Delirium (hardest last). Past ~120 total points, allocation order stops mattering much.",
    source: atlasSource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },

  {
    id: "cluster-undergeared-opener",
    name: "Alternative opener for undergeared characters (Scorpius)",
    order: 4,
    group: "general",
    description:
      "Shrine cluster → magic-monster circle → Eons of Contamination (irradiated tablets, T6+/area 70+) → Chosen Path (Rogue Exiles) → Journey Ahead. (0.5.5 nodes No Simple Battles, Valuable Paths, Specialized Seeker, Archaeological Interest were removed in 1.0.)",
    source: video05Source(["jOU2zNgLxJ0@08:22", "jOU2zNgLxJ0@10:07"], { verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "cluster-desert-adept",
    treeNodes: ["Desert Adept"],
    name: "Desert Adept",
    order: 5,
    group: "general",
    description:
      "Desert-map notable next to Mutating Monsters and Eons of Escalation. Take it only if you farm Desert maps: more Essences, more rares and more rare modifiers there.",
    descriptionPro:
      "Current effect (1.0.0c): 100% increased chance of Essences in Desert Areas; Desert Essences 30% more likely to be Perfect; Rare packs in Desert Areas 15% more likely to have an additional Rare; Desert rares 20% more likely to have Monster Modifiers. 1.0.0c removed its doubled Effectiveness for Desert rares and the 20% increased Toughness of Desert monsters, so it no longer makes Desert maps harder. Reached from Mutating Monsters or Eons of Escalation.",
    source: atlasSource({
      asOfPatch: "1.0.0c",
      note: `${TREE_1_0_NOTE} 1.0.0c rework from GGG's 1.0.0c patch notes (https://pathofexile2.com/community/post/12865, checked 2026-12-20).`,
    }),
  },

  // --- Mechanic sub-trees: Breach (Genesis Tree / Keepers of the Flame) ---
  {
    id: "cluster-breach-banded-fruit",
    treeNodes: ["Breeding Program"],
    name: "Breeding Program: Banded Fruit",
    order: 1,
    group: "mechanic-subtree",
    mechanic: "breach",
    description: "First Breach sub-tree priority.",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "cluster-breach-diverse-control",
    treeNodes: ["Diverse Control"],
    name: "Diverse Control",
    order: 2,
    group: "mechanic-subtree",
    mechanic: "breach",
    description: "Second Breach sub-tree priority.",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "cluster-breach-monster-count",
    name: "Breach monster-count nodes",
    order: 3,
    group: "mechanic-subtree",
    mechanic: "breach",
    description: "Increases monster count in breach encounters for more Hiveblood.",
    source: atlasSource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "cluster-breach-sole-purpose",
    treeNodes: ["Sole Purpose"],
    name: "Sole Purpose: Destruction",
    order: 4,
    group: "mechanic-subtree",
    mechanic: "breach",
    description: "More Ailith abilities that spawn extra monsters.",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },

  // --- Mechanic sub-trees: Abyss ---
  {
    id: "cluster-abyss-shadow-of-undeath",
    treeNodes: ["Shadow of Undeath"],
    name: "Shadow of Undeath",
    order: 1,
    group: "mechanic-subtree",
    mechanic: "abyss",
    description: "Core Abyss sub-tree node.",
    source: strategySource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  // "cluster-abyss-lightless-legions" (0.5.5) is retired: not in the 1.0 Abyss tree. Its saved tick is kept, see
  // RETIRED_ATLAS_CLUSTER_IDS in ./atlasPoints.
  {
    id: "cluster-abyss-rogue-exile",
    name: "Rogue Exile nodes (Abyss)",
    order: 3,
    group: "mechanic-subtree",
    mechanic: "abyss",
    description: "Rogue Exile nodes paired with Abyss tablets.",
    source: strategySource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "cluster-abyss-balance-of-power",
    treeNodes: ["Balance of Power"],
    name: "Balance of Power: Ulaman",
    order: 4,
    group: "mechanic-subtree",
    mechanic: "abyss",
    description:
      "Prefer over From Below/Sprawling Rupture while questing Abyss — avoid inflating encounter size/duration until the quest is done.",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },

  // --- Mechanic sub-trees: Delirium (two-part quest) ---
  {
    id: "cluster-delirium-part1-willow",
    name: "Part 1: Withered Willow — amulet anointing",
    order: 1,
    group: "mechanic-subtree",
    mechanic: "delirium",
    description:
      "Do at T11, mid-progression. Kill 5 map bosses with delirium mirror fog active to unlock amulet anointing.",
    source: atlasSource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "cluster-delirium-part1-emotions",
    treeNodes: ["I know your childhood fears..."],
    name: "Part 1: \"I know your childhood fears...\"",
    order: 2,
    group: "mechanic-subtree",
    mechanic: "delirium",
    description:
      "Clear the first 4 passive-point maps for more liquid emotion drops, then pass through mirrors incidentally until you have enough for a decent anoint.",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "cluster-delirium-part2-simulacrum",
    name: "Part 2: Grand Mirror → Simulacrum → Tangmazu",
    order: 3,
    group: "mechanic-subtree",
    mechanic: "delirium",
    description:
      "Save for last — hardest mechanic. Kill the map boss's mirrored copy alongside the original, spread fog to spawn a Simulacrum (7-stage fight), then bring the Raven's Reflection key to the Withered Willow to fight Tangmazu for the remaining tree points.",
    source: atlasSource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },

  // --- Mechanic sub-trees: Ritual ---
  {
    id: "cluster-ritual-subtree",
    name: "Ritual sub-tree — Tribute deferral",
    order: 1,
    group: "mechanic-subtree",
    mechanic: "ritual",
    description:
      "Defer Tribute to fish Omens/chase uniques. 0.5.5 fixed Invigorated Sacrifices granting far more Tribute than intended, so Tribute totals from pre-0.5.5 guides may run high.",
    source: strategySource({
      verified: "unverified",
      note: "Invigorated Sacrifices fix is from the 0.5.5 patch notes. Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27.",
    }),
  },
  {
    id: "cluster-ritual-royal-lenience",
    treeNodes: ["Royal Lenience"],
    name: "Royal Lenience",
    order: 5,
    group: "mechanic-subtree",
    mechanic: "ritual",
    description:
      "Tribute already offered to the King can be used to Defer items; Deferring this way costs 500% more Offered Tribute. Lets Tribute you gave up still buy a deferral.",
    source: patchSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "cluster-ritual-tablet-reroll",
    name: "Tablet mod: rerolling favours costs 20-30% reduced tribute",
    order: 2,
    group: "mechanic-subtree",
    mechanic: "ritual",
    description: "Mandatory tablet modifier — aim for 28-30% if running only one.",
    source: atlasSource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "cluster-ritual-tablet-sacrifice",
    name: "Tablet mod: sacrificed monsters grant 18-30% increased tribute",
    order: 3,
    group: "mechanic-subtree",
    mechanic: "ritual",
    description: "Secondary tablet modifier priority.",
    source: atlasSource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "cluster-ritual-tablet-omens",
    name: "Tablet mod: favours 35-70% increased chance to be Omens",
    order: 4,
    group: "mechanic-subtree",
    mechanic: "ritual",
    description: "Tablet modifier priority for Omen-focused setups.",
    source: atlasSource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },

  {
    id: "cluster-ritual-quest-passives",
    treeNodes: ["Reborn in Shadow", "From the Mists", "Invigorated Sacrifices"],
    name: "Ritual notables: Reborn in Shadow, From the Mists, Invigorated Sacrifices",
    order: 6,
    group: "mechanic-subtree",
    mechanic: "ritual",
    description:
      "Reborn in Shadow and From the Mists are open from the start. Invigorated Sacrifices unlocks once you beat the Ritual pinnacle boss; Attrition is one of its options.",
    source: video05Source(["VSeDfybR3Cc@25:21"], {
      asOfPatch: "1.0",
      note: "Nodes and unlock rules from https://poe2db.tw/us/Atlas_passive_skill, read 2026-12-23; ConquestCapped's 1.0 Ritual farming guide takes all three.",
    }),
  },

  // --- Mechanic sub-trees: Expedition ---
  {
    id: "cluster-expedition-atlas-tree",
    name: "Expedition Atlas Passive Tree",
    order: 1,
    group: "mechanic-subtree",
    mechanic: "expedition",
    treeNodes: [
      "Feeling Lucky?",
      "Gaining Traction",
      "The Quest Continues",
      "Sown Seeds",
      "Buried Ambition",
      "Face the Past",
      "Strategic Advantage",
      "Cultivate the Sea",
      "Expanding Territory",
      "Double or Nothing",
      "Calculated Investment",
      "Steady Development",
    ],
    description:
      "Dedicated Expedition Atlas tree (verified in 1.0 tree data, including 'Feeling Lucky?' for Liquid Verisium and Grand Expedition notables).",
    descriptionPro:
      "Dedicated Expedition Atlas tree (verified in 1.0 tree data, including 'Feeling Lucky?' for Liquid Verisium and Grand Expedition notables). Since 0.5.5 Expedition is a core Atlas mechanic in every league.",
    source: atlasSource({
      asOfPatch: "1.0",
      note: TREE_1_0_NOTE,
    }),
  },
];

export const memoryForks: MemoryFork[] = [
  {
    id: "fork-top-left",
    treeNodes: ["History of the Vaal", "History of the Precursors", "Patriarch's Power"],
    branch: "top-left",
    title: "Top-Left Fork",
    nodes: [
      "History of the Vaal",
      "History of the Precursors",
      "Patriarch's Power",
    ],
    description:
      "Upper-tree city and tablet-scaling cluster in 1.0.",
    descriptionPro:
      "Upper-tree city and tablet-scaling cluster in 1.0. Replaces 0.5.5's Risk and Reward, Enigmatic Intensification, and Memories of the Vaal/Maraketh (removed in 1.0).",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "fork-top-right",
    treeNodes: ["History of the Ezomytes", "History of the Faridun", "Matriarch's Power"],
    branch: "top-right",
    title: "Top-Right Fork",
    nodes: [
      "History of the Ezomytes",
      "History of the Faridun",
      "Matriarch's Power",
    ],
    description:
      "Upper-tree city and boss/tablet-scaling cluster in 1.0.",
    descriptionPro:
      "Upper-tree city and boss/tablet-scaling cluster in 1.0. Replaces 0.5.5's Controlled Climates, Hard-Won Treasures, and Memories of the Ezomytes/Karui (removed in 1.0).",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
  {
    id: "fork-top",
    treeNodes: ["Desert Mastery", "Divine Power", "Environment of the Exceptional"],
    branch: "top",
    title: "Top Fork",
    nodes: [
      "Desert Mastery",
      "Divine Power",
      "Environment of the Exceptional",
    ],
    description:
      "Upper-tree Rare Tablet (+1 max mod) and Exceptional gear cluster in 1.0 alongside Desert Mastery.",
    descriptionPro:
      "Upper-tree Rare Tablet (+1 max mod) and Exceptional gear cluster in 1.0 alongside Desert Mastery. Replaces 0.5.5's Curiously Durable Stone and Partial Translation (removed in 1.0).",
    source: atlasSource({ asOfPatch: "1.0", note: TREE_1_0_NOTE }),
  },
];
