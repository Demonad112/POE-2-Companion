import type { RoadmapStep } from "@/lib/types";
import { digestSource, guides10Source, research10Source, video05Source, videoSource } from "./sourceMeta";

/** 1.0 pages behind the re-checked steps, read 2026-12-27. */
const CC = "ConquestCapped's 1.0 endgame guide (Dec 12)";
const OVERGEAR = "Overgear's 1.0 endgame guide (Dec 18)";
const EZG = "EZG's 1.0 endgame guide (Dec 24)";
const KAMI = "Kami Labs' 1.0 Atlas article (Dec 9)";

/**
 * Step ids are the localStorage key for checklist progress, and action items
 * are keyed by index — keep ids stable and only append to an existing step's
 * actionItems. `order` is only a sort key and can change freely.
 *
 * Video ids used in citations:
 *   uMHfOL8sT6I Fubgun 0.5.5 Atlas · 5Vp_3gUFbwI Lazy Exile 0.5.5 ·
 *   2IvZ4D9b5bs Fubgun 0.5.5 farms · VSeDfybR3Cc Asmodeus ·
 *   -R5KjDJQu9w / -oMeaRoAX-o Fubgun 0.5 · jOU2zNgLxJ0 Scorpius ·
 *   yHLuC_pnFco MyleSwi · lsu7-ITJe_M / zMFBAr1a6SA Spud the King
 */
export const roadmapSteps: RoadmapStep[] = [
  // ─── Campaign end ────────────────────────────────────────────────────────
  {
    id: "step-campaign-end",
    order: 1,
    phase: "campaign-end",
    title: "Open your first map from the Ziggurat Refuge",
    why: "After The Beast in Act 6, Doryani hands you your first Waystone in the Refuge: put it in the Map Device and mapping starts.",
    description:
      "In 1.0 the campaign ends when you kill The Beast in Act 6. You then travel to The Ziggurat Refuge, where Doryani gives you your first Waystone; put it in the Map Device to open your first map, then follow his quest toward the nearest Precursor Tower.",
    source: guides10Source(`${OVERGEAR} and ${EZG}.`),
  },
  {
    id: "step-atlas-rules",
    order: 2,
    phase: "campaign-end",
    title: "Know the three rules of the Atlas rush",
    why: "Ordinary maps no longer give core Atlas points, so route through the Fortress maps that do.",
    coreTips: [0, 1, 2],
    description:
      "In 1.0 ordinary map completions no longer give core Atlas points. The core tree takes 75 points, and they come only from Fortress maps marked with a star icon and from Fortress quest rewards, so path to those.",
    tips: [
      "Hover a Fortress map: its star icon shows how many core Atlas points it gives. An unmarked map can still lead to a quest objective.",
      "Every Arbiter kill also gives Atlas points (repeat kills pay since 1.0.0b Hotfix 2), but no kill completes the Fortress for you.",
      "Each league mechanic has its own tree and points; its pinnacle boss gives 3 points to that tree, except Expedition.",
    ],
    relatedMistakeIds: ["m-clearing-maps-pre-atlas", "m-atlas-trap-nodes"],
    source: guides10Source(`${EZG}, ${KAMI} and ${CC}. Repeat kills from GGG's 1.0.0b Hotfix 2 notes (https://exiledata.com/notes/1.0.0b).`),
  },
  {
    id: "step-hilda-contract",
    order: 3,
    phase: "campaign-end",
    title: "Hilda's Camp — first Great Beast only → Mighty Prey",
    why: "Mighty Prey upgrades map bosses to drop a higher-tier Waystone: your main tier-climbing engine.",
    description:
      "Hilda's camp is right next to where you start. Kill only her first Great Beast and take Mighty Prey: 25% chance to upgrade a Normal Map Boss to a Powerful Map Boss, which drops a Waystone one tier higher. One point is enough for now — this is your core tier-climbing engine. Her next beast needs a T5+ Waystone, so leave the rest for later.",
    benchmarkGateIds: ["b-waystone-breakpoints"],
    source: videoSource(["5Vp_3gUFbwI@03:03", "VSeDfybR3Cc@03:02"], {
      verified: "unverified",
      note: "Spud the King (lsu7-ITJe_M@20:09) doesn't prioritise Hilda early; 2 of 3 progression guides do. Next-beast T5+ requirement: zMFBAr1a6SA@09:07. Hidden: no 1.0 source found when the roadmap was re-checked on 2026-12-27.",
    }),
  },
  {
    id: "step-waystone-engine",
    order: 4,
    phase: "campaign-end",
    title: "Run the Waystone engine",
    why: "Running out of Waystones is the most common early stall. Powerful bosses and the Forgemaster's Bench keep you climbing.",
    diagram: "waystone-ladder",
    description:
      "Only a Powerful Map Boss drops a Waystone one tier higher, and the Forgemaster's Bench turns three Waystones into one of the next tier, so route every map around them.",
    actionItems: [
      "Use the Forgemaster's Bench (Act 3) to turn 3 Waystones into 1 of the next tier",
      "Buy Waystones from Doryani for Gold; he sells one tier below your highest completed map",
      "Combine Doryani stones with the Forgemaster's Bench to climb tiers faster",
      "Path through Powerful Map Boss nodes and put your best Waystone in them",
      "Alchemy your Waystones from T6 and stop at 5 modifiers: a 6th leaves the map without a revive",
      "Take Eons of Domination so Powerful Map Bosses drop Overseer Tablets; one makes any map's boss powerful",
      "Keep a few spare T5 and T10 Waystones; the Gateways and Enigma Chambers need them",
    ],
    relatedMistakeIds: ["m-ignore-waystone-sustain", "m-alch-low-tiers"],
    source: guides10Source(`${CC}, ${OVERGEAR} and ${EZG}. Eons of Domination from the 1.0.1 Atlas tree data; Gateway and Enigma tiers from research done 2026-12-24 (Overgear).`),
  },

  // ─── Precursor Fortress ─────────────────────────────────────────────────
  {
    id: "step-precursor-tower",
    order: 5,
    phase: "precursor-fortress",
    title: "Rush the first Precursor Tower → Ancient Gateway → Burning Monolith",
    why: "Revealing the Fortress is what starts giving Atlas points, so go straight there.",
    diagram: "atlas-path",
    description:
      "Completing the nearest Precursor Tower reveals the land around it; the Ancient Gateway then reveals the Fortress and opens its maps. In 1.0 only Fortress maps marked with an icon give core Atlas points, so path to them and on to the Burning Monolith, which gives the quest for the two Gateways.",
    actionItems: [
      "Do your 3rd Ascendancy at about level 70 with a full 75% Honour Resistance relic set",
    ],
    tips: [
      "Save one guaranteed Barya node until you can run it with a T11+ Waystone (area level 75): the 4th Ascendancy needs a level 75+ Barya.",
    ],
    benchmarkGateIds: ["b-ascendancy-3-at-70", "b-honour-75"],
    source: guides10Source(`${CC}, ${EZG} and ${KAMI}. Ascendancy level, Honour and Barya tier from research done 2026-12-24; the pages weren't opened.`),
  },
  {
    id: "step-gateways",
    order: 6,
    phase: "precursor-fortress",
    title: "Light both Gateway beacons",
    why: "The two Gateways lead to the Enigma Chambers, whose bosses drop the missing fragments.",
    description:
      "The Burning Monolith sends you to the Western and Eastern Gateways. Clear both on the way to their Enigma Chambers; the East Gateway needs a T5+ Waystone.",
    benchmarkGateIds: ["b-gateway-t5"],
    source: research10Source(`${CC}; the T5 requirement from Overgear.`),
  },
  {
    id: "step-enigma-chambers",
    order: 7,
    phase: "precursor-fortress",
    title: "Enigma Chambers → Weathered + Ancient Crisis Fragments",
    why: "These two chamber bosses drop the fragments you need for your first Arbiter of Ash.",
    description:
      "Both need a T10+ Waystone. Kill Count Geonor in the Western chamber for the Ancient Crisis Fragment and Doryani in the Eastern chamber for the Weathered one. The third fragment is already in place for your first Arbiter of Ash.",
    tips: [
      "Don't clear Fortress nodes for their own sake — path to objectives and icon maps only. In 1.0 the Fortress is no longer completed for you, and only icon maps give core points.",
    ],
    benchmarkGateIds: ["b-enigma-t10"],
    relatedMistakeIds: ["m-clearing-fortress-nodes"],
    source: research10Source(`ConquestCapped's 1.0 Arbiter of Ash guide (Dec 12), ${CC} and ${EZG}; the T10 requirement from Overgear.`),
  },
  {
    id: "step-sustain-cluster",
    order: 8,
    phase: "precursor-fortress",
    title: "Allocate the sustain/tablet-unlock cluster",
    why: "These points only add Waystone drops and tablet unlocks. League mechanics here are the classic trap.",
    description:
      "Allocate in this order — this block is 100% sustain and tablet unlocks, zero league mechanics. Eons of Domination unlocks Overseer Tablets; Eons of Contamination unlocks Irradiated Tablets. Putting early points into Abyss, Delirium or Breach here is the classic trap. (Updated for the 1.0 75-point Atlas tree overhaul.)",
    actionItems: [
      "Edict's Aftermath",
      "Eons of Escalation",
      "Eons of Domination",
      "Mutating Monsters",
      "The Chosen Path: Essences",
      "The Journey Ahead: Effectiveness",
      "Adaptive Biology",
      "Nemesis Rising",
      "Eons of Contamination",
      "Optional: search \"waystone\" in the Atlas tree and take every Waystone-drop node first",
    ],
    tips: [
      "Undergeared? Scorpius's safer opener: shrine cluster → magic-monster circle → Eons of Contamination (irradiated tablets, area 70+) → Chosen Path (Rogue Exiles) → Journey Ahead.",
    ],
    relatedMistakeIds: ["m-difficulty-nodes", "m-atlas-trap-nodes"],
    source: video05Source(["VSeDfybR3Cc@08:06", "lsu7-ITJe_M@04:04", "jOU2zNgLxJ0@08:22"], {
      asOfPatch: "1.0",
      note: "Node names verified against the 1.0 Atlas tree (https://poe2db.tw/data/atlas-skill-tree/1.0/data_us.json, fetched 2026-12-18).",
    }),
  },

  // ─── Arbiter of Ash ─────────────────────────────────────────────────────
  {
    id: "step-arbiter-of-ash",
    order: 9,
    phase: "arbiter-of-ash",
    title: "Kill Arbiter of Ash (quest version)",
    why: "Beating Ash unlocks stronger tablets (3 modifiers), a big boost to map sustain.",
    coreTips: [0],
    diagram: "boss-order",
    description:
      "Bring the two Enigma fragments to the Burning Monolith. The quest fight has two phases and unlimited attempts; below 50% life it turns immune and heals to full, so learn it rather than face-tank it. PoE2DB lists 45% Fire Resistance and -15% Cold Resistance.",
    tips: [
      "The kill unlocks the Atlas lock that lets tablets roll 3 modifiers (Regal) — a big sustain spike, so beat Ash as fast as possible.",
      "Repeat fights need all three Crisis Fragments, which drop from Citadel bosses or can be traded.",
    ],
    source: research10Source(`ConquestCapped's 1.0 Arbiter of Ash guide (Dec 12) and ${OVERGEAR}; resistances from https://poe2db.tw/us/The_Arbiter_of_Ash; the 3-modifier unlock from the research.`),
  },

  // ─── T11 checkpoint ─────────────────────────────────────────────────────
  {
    id: "step-build-strength-fork",
    order: 10,
    phase: "t11-checkpoint",
    title: "Pick your track: fast-track to T15, or park at T11",
    why: "Your clear speed decides whether you push to T15 now or gear up at T11 first.",
    description:
      "After Arbiter of Ash, your build's clear speed decides the route. Strong build: Track A, skip side mechanics and push into the inner Fortress at T14 to T15. Average, SSF or hardcore build: Track B, stop climbing at T11 and gear up there. Both lead into the Arbiter of Divinity questline, which is where most core Atlas points come from.",
    tips: [
      "Track A (Fubgun, Lazy Exile): optionally clear the Withered Willow (5 Delirium-fog map bosses) for a cheap early amulet anoint, and finish your 4th Ascendancy (about 30 to 40% more damage) before the Arbiter of Divinity.",
      "Track B (Asmodeus, CyclonDefinitiv): T11 is area level 75, so item level 75 drops already cover tier-1 flat damage, +3 amulets, tier-1/2 life, tier-2 defences and level-18 gems. Take 1 Corrupted Nexus for a Doryani point and Stitch the Flesh (+1 revival in maps).",
      "Track B also: farm an item level 75 four-trial Djinn Barya in T11 maps for the 4th Ascendancy at level 85+, then run the Abyss (Well of Souls → Kulemak) and Breach (Monastery of the Keepers → Xesht) questlines for currency and early Genesis Tree belts and rings.",
      "Not sure? Pick Track B: it only costs time, while Track A on a build that can't clear T14 costs revives and gear.",
    ],
    benchmarkGateIds: ["b-t11-gear-floor"],
    relatedMistakeIds: ["m-rush-t15"],
    source: digestSource("The two-track split comes from the 0.5.5 endgame update spec, which merges Fubgun and Lazy Exile (fast-track) with Asmodeus and CyclonDefinitiv (T11 park). Each half is covered by the steps below; the fork itself is the spec's framing."),
  },
  {
    id: "step-t11-park",
    order: 11,
    phase: "t11-checkpoint",
    title: "Grind T11 as the key gearing checkpoint",
    why: "T11 drops already cover most good gear. Don't climb past what you clear fast.",
    description:
      "Waystone tiers 1 to 16 run from area level 65 to 80, so T11 drops item level 75 gear. Higher tiers drop better loot, but if T14–T15 is slow for your build, stop climbing and farm T11 until your gear is right.",
    tips: [
      "Look up your weapon base's item-level breakpoint (poe2db / wiki) and rush to the tier that drops it — weapons are usually the biggest upgrade.",
    ],
    benchmarkGateIds: ["b-t11-gear-floor", "b-waystone-5mod"],
    relatedMistakeIds: ["m-rush-t15", "m-defenses-before-tiers"],
    source: research10Source(`${OVERGEAR} for the area levels; T11 as the gearing tier from the research.`),
  },
  {
    id: "step-doryani-revival",
    order: 12,
    phase: "t11-checkpoint",
    title: "Take one Doryani point for the extra revival",
    why: "One cheap Doryani point gives you an extra revive in maps.",
    description:
      "Clear the nearest corrupted zone's nexus (kill its boss) to unlock Doryani and one point — spend it on the extra revive (Stitch the Flesh).",
    source: video05Source(["VSeDfybR3Cc@13:09"], {
      verified: "unverified",
      note: "Hidden: no 1.0 source found when the roadmap was re-checked on 2026-12-27.",
    }),
  },
  {
    id: "step-delirium-part1",
    order: 13,
    phase: "t11-checkpoint",
    title: "Delirium Part 1 only — amulet anointing unlock",
    why: "Unlocks amulet anointing. Stop there: the rest of Delirium is the hardest and comes last.",
    description:
      "Path to the Withered Willow, kill 5 map bosses with delirium mirror fog active to unlock amulet anointing, then clear the first 4 passive-point maps for more liquid emotion drops. Otherwise just pass through mirrors incidentally — don't push Delirium further yet, it's the hardest mechanic and is sequenced last. Skip it entirely if your build has no cheap anoint.",
    source: video05Source(["VSeDfybR3Cc@14:10", "5Vp_3gUFbwI@06:53"], {
      verified: "unverified",
      note: "Hidden: no 1.0 source found when the roadmap was re-checked on 2026-12-27.",
    }),
  },
  {
    id: "step-abyss-breach",
    order: 14,
    phase: "t11-checkpoint",
    title: "Layer Abyss, then Breach, while mapping",
    why: "Abyss then Breach are the best early currency and gear sources while you keep mapping.",
    description:
      "Canonical opener: Abyss (universal currency, Desecrated Bones, Omens; Well of Souls → Kulemak), then Breach (jewellery and catalysts at the Monastery → Xesht) — best for early gearing, especially belts. Abyss → Ritual is a valid alternative. Point maps can be run at your cheapest Waystone tier.",
    tips: [
      "On every mechanic point map, finish the mechanic before you step into the boss arena (the checkpoint turns orange) — killing the boss first sometimes fails to award the point.",
    ],
    relatedMistakeIds: ["m-golden-rule-tablets-while-questing", "m-boss-before-mechanic"],
    source: video05Source(["VSeDfybR3Cc@14:10", "zMFBAr1a6SA@14:11"], {
      verified: "unverified",
      note: "Hidden: no 1.0 source found when the roadmap was re-checked on 2026-12-27.",
    }),
  },
  {
    id: "step-level85-ascendancy",
    order: 15,
    phase: "t11-checkpoint",
    title: "Hit level 85+, finish your 4th Ascendancy",
    why: "Your 3rd and 4th Ascendancy points are worth roughly 30–40% more damage for most classes.",
    description:
      "The lowest 4-trial Barya is level 75, which T11 farming guarantees. The 3rd and 4th Ascendancy points are ~30–40% more damage for most classes — \"optional, but not really\".",
    benchmarkGateIds: ["b-level85-ascendancy"],
    source: videoSource(["5Vp_3gUFbwI@06:06", "VSeDfybR3Cc@18:13"], {
      verified: "unverified",
      note: "Hidden: no 1.0 source found when the roadmap was re-checked on 2026-12-27.",
    }),
  },

  // ─── Arbiter of Divinity and core Atlas points ─────────────────────────────
  {
    id: "step-find-halls",
    order: 16,
    phase: "arbiter-of-divinity-loop",
    title: "Quest Halls: Matriarch Hall + Patriarch Hall",
    why: "Both Halls must be cleared for the Origin Spark and Cradle you need for the Arbiter of Divinity.",
    description:
      "Doryani sends you to the Patriarch and Matriarch Halls, whose guardians drop the Origin Spark and Origin Cradle. Both need a T15+ Waystone, and both bosses are hard.",
    tips: [
      "1.0: both Halls fail if you die in them, and you can't run that Hall again. Go in prepared.",
    ],
    coreTips: [0],
    source: research10Source(`${CC}, ${OVERGEAR} and ${EZG}; the T15 requirement from Overgear.`),
  },
  {
    id: "step-kill-divinity",
    order: 17,
    phase: "arbiter-of-divinity-loop",
    title: "Kill the quest Arbiter of Divinity",
    why: "This kill opens the top of the Atlas tree. It does not unlock the full Atlas.",
    coreTips: [0],
    description:
      "Take the Origin Spark and Cradle to the Origin Tower and kill the Arbiter. PoE2DB lists 45% Lightning Resistance and -15% Fire Resistance, so lightning builds should bring exposure and a curse.",
    tips: [
      "This kill will NOT unlock your full Atlas. In 1.0 no kill does: it gives Atlas points, and the rest of the 75 core points come from Fortress icon maps and quest rewards.",
      "Reach the top of the Atlas tree for Divine Power (Rare Tablets with +1 maximum modifier) and Patriarch's/Matriarch's Power.",
    ],
    benchmarkGateIds: ["b-pinnacle-readiness"],
    relatedMistakeIds: ["m-quest-divinity-expectation"],
    source: guides10Source(`${CC}, ${OVERGEAR}, ${EZG} and ${KAMI}. Resistances and area from https://poe2db.tw/us/The_Arbiter_of_Divinity; nodes from the 1.0.1 Atlas tree data.`),
  },
  {
    id: "step-memory-forks",
    order: 18,
    phase: "arbiter-of-divinity-loop",
    title: "Allocate the top-of-tree passives and memory forks",
    why: "These top-of-tree points give better tablets and early jewellery. Take them right after the quest Arbiter kill.",
    description:
      "Divine Power (Rare tablets, +1 max mod) → Rogue Exile cluster (Fellow Outcasts, Dressed in Fineries) → essence/magic-monster paths → Mountain Mastery: Tablets, then the upper city/power forks (updated for the 1.0 Atlas tree).",
    actionItems: [
      "Top-left fork: History of the Vaal, History of the Precursors, Patriarch's Power",
      "Top-right fork: History of the Ezomytes, History of the Faridun, Matriarch's Power",
      "Top fork: Desert Mastery, Divine Power, Environment of the Exceptional",
      "Healing the Land (Fracturing Orbs from Cleansed Monsters)",
      "Anomaly-map Lineage Support drop nodes — before you run any anomaly map or Jado quest",
    ],
    relatedMistakeIds: ["m-lineage-nodes-late"],
    source: video05Source(
      [
        "VSeDfybR3Cc@19:15",
        "VSeDfybR3Cc@21:17",
        "lsu7-ITJe_M@16:08",
        "jOU2zNgLxJ0@12:12",
      ],
      {
        asOfPatch: "1.0",
        note: "Node names verified against the 1.0 Atlas tree (https://poe2db.tw/data/atlas-skill-tree/1.0/data_us.json, fetched 2026-12-18).",
      },
    ),
  },
  {
    id: "step-repeat-divinity-loop",
    order: 19,
    phase: "arbiter-of-divinity-loop",
    title: "Hunt one Matriarch + Patriarch pair for each repeat kill",
    why: "Each extra Arbiter of Divinity kill needs another Origin Spark and Cradle from the two Halls.",
    description:
      "For each repeat Arbiter of Divinity kill you need another Origin Spark and Origin Cradle: clear a Patriarch Hall and a Matriarch Hall again, or trade for them. The old 5-cycle Cardinal Device loop is gone.",
    tips: [
      "1.0: a death in either Hall fails it for good, so don't run them on a build that's still dying in red maps.",
    ],
    source: guides10Source(`${CC}, ${OVERGEAR} and ${EZG}.`),
  },
  {
    id: "step-cardinal-device",
    order: 20,
    phase: "arbiter-of-divinity-loop",
    title: "Repeat the Arbiter of Divinity for more Atlas points",
    why: "Every Arbiter kill gives Atlas points, but no kill finishes the tree. Keep clearing Fortress icon maps too.",
    description:
      "Kill the stronger, non-quest Arbiter of Divinity with each new Spark and Cradle. GGG's 1.0.0b Hotfix 2 fixed Arbiter of Divinity and Arbiter of Ash not granting Atlas points on every kill, so repeat kills are a core-point source. Each kill gives 3 points (Output Lag and AOEAH agree; GGG hasn't published the number or whether repeat kills are capped). 1.0 removed the old auto-completion of the Fortress.",
    benchmarkGateIds: ["b-divinity-t15"],
    relatedMistakeIds: ["m-quest-divinity-expectation"],
    source: guides10Source(`Repeat-kill points from 1.0.0b Hotfix 2 (https://exiledata.com/notes/1.0.0b); 3 per kill from Output Lag (https://outputlag.com/guides/path-of-exile-2-atlas-passive-points/) and AOEAH; the removed auto-completion from ${EZG} and ${KAMI}.`),
  },
  {
    id: "step-spend-full-tree",
    order: 21,
    phase: "arbiter-of-divinity-loop",
    title: "Spend the full tree — skip the trap nodes",
    why: "Atlas points can't be refunded, so fill the tree toward your farm and skip the trap nodes.",
    description:
      "As your points come in, fill the tree toward your farm. In 1.0 the core tree takes 75 points (Output Lag's count), and each league mechanic has its own tree and separate points. Check the trap-node list first: points can't be refunded.",
    actionItems: [
      "Search \"rare\" and \"tablet\" in the Atlas tree and take them all",
      "Skip the trap nodes; the Atlas page's Traps tab and search strings find them for you",
      "Doryani branch: Stitch the Flesh → Hidden Patterns → Remnants of the Greatness → Map Irradiation or Volatile Connection",
      "Leave the city/middle-region nodes for last if you farm outside cities",
      "Pick your biomes (Atlas page) to match your farm",
    ],
    relatedMistakeIds: ["m-atlas-trap-nodes"],
    source: videoSource([
      "uMHfOL8sT6I@07:37",
      "5Vp_3gUFbwI@09:12",
      "-R5KjDJQu9w@08:19",
      "VSeDfybR3Cc@22:18",
    ], {
      verified: "unverified",
      note: "Hidden: no 1.0 source found when the roadmap was re-checked on 2026-12-27.",
    }),
  },

  // ─── Full tree ──────────────────────────────────────────────────────────
  {
    id: "step-close-out-tree",
    order: 22,
    phase: "full-tree",
    title: "Close out the remaining tree",
    why: "Spend what's left on generic quantity, then the mechanic sub-trees you want, hardest last.",
    description:
      "Once the core tree is close to full, remaining points go to generic quantity/rarity/pack-size, then the mechanic sub-trees you still want. Recommended close-out order: Ritual → Vaal Temple → Delirium (hardest last). Fubgun's alternative: pick the one mechanic you'll farm right after the first Divinity kill and earn currency with its tablets while you hunt Halls.",
    relatedMistakeIds: ["m-spread-atlas-points"],
    source: video05Source(["VSeDfybR3Cc@25:21", "-R5KjDJQu9w@06:02"], {
      verified: "unverified",
      note: "Hidden: no 1.0 source found when the roadmap was re-checked on 2026-12-27.",
    }),
  },

  // ─── Masters & league quest chains ──────────────────────────────────────
  {
    id: "step-chain-doryani",
    order: 23,
    phase: "masters-and-mechanics",
    title: "Master: Doryani — corrupted nexuses",
    why: "Doryani's nexuses cleanse regions for bonus currency and unlock his branch.",
    description:
      "Doryani's Atlas quest starts with Legacy of the Precursors. Clear three Corrupted Nexuses and kill the Immured Fury. With Healing the Land, cleansed areas get extra Cleansed Monster packs that can drop Fracturing Orbs.",
    actionItems: [
      "Clear your first corrupted nexus",
      "Clear 3 corrupted nexuses in total",
      "Kill the Immured Fury that spawns after the third",
    ],
    source: research10Source(`${CC}, ${OVERGEAR}, and ConquestCapped and Dving 1.0 Corrupted Nexus guides (Dec 13). Healing the Land from the 1.0.1 Atlas tree data.`),
  },
  {
    id: "step-chain-hilda",
    order: 24,
    phase: "masters-and-mechanics",
    title: "Master: Hilda — Great Beasts",
    why: "Great Beasts feed boss-rush and Omen Abyss setups.",
    description:
      "Hilda reveals Great Beasts in maps near her camp. Best Master for boss-rush and Omen-Abyss setups.",
    actionItems: [
      "Great Beast #1 (done at campaign end for Mighty Prey)",
      "Great Beasts #2 and #3 (from T5+)",
      "Immutable Fury quest line → Great Beast #4 in a nearby map",
    ],
    source: videoSource(["5Vp_3gUFbwI@09:12", "uMHfOL8sT6I@10:40"], {
      verified: "unverified",
      note: "Hidden: no 1.0 source found when the roadmap was re-checked on 2026-12-27.",
    }),
  },
  {
    id: "step-chain-jado",
    order: 25,
    phase: "masters-and-mechanics",
    title: "Master: Jado — Sealed Vault and anomaly maps",
    why: "Jado unlocks exceptional items and Lineage Support gems.",
    description:
      "Jado's options add uniques from map bosses and unique strongboxes. His quest has you complete the four anomaly maps he lists, and anomaly map bosses can drop Lineage Supports with the right Atlas nodes.",
    actionItems: [
      "Allocate the anomaly-map Lineage Support drop nodes first",
      "Clear the Sealed Vault / first anomaly map to unlock Jado",
      "Clear the four anomaly maps he lists (e.g. The Jade Isles, Derelict Mansion, Sacred Reservoir)",
    ],
    tips: [
      "1.0: the Sealed Vault, The Jade Isles, Sacred Reservoir and Derelict Mansion fail if you die in them, and you can't run them again.",
    ],
    coreTips: [0],
    relatedMistakeIds: ["m-lineage-nodes-late"],
    source: guides10Source(`${CC} and ${EZG}. Lineage Support nodes from the 1.0.1 Atlas tree data.`),
  },
  {
    id: "step-chain-ritual",
    order: 26,
    phase: "masters-and-mechanics",
    title: "Ritual — King in the Mists → The Bodach",
    why: "Its quest chain ends in The Bodach and earns the Ritual tree its Atlas points.",
    description:
      "Ritual's hub is Caer Tarth, west of the Refuge. On the 5 Rite maps, save your best Ritual tablets and Waystones for the last ones, because each map you finish raises the Tribute. The Bodach gives 3 Ritual Atlas points per kill.",
    actionItems: [
      "Path to Caer Tarth and run its point maps",
      "Offer Tribute to the King until he drops 'An Audience with the King'",
      "Use it at the Crux of Nothingness and kill the King in the Mists",
      "Put his head on the effigy in Caer Tarth to start the Rite of the Nameless",
      "Run the Rite maps; the last Ritual in each drops an effigy piece (5 in all)",
      "Complete the effigy and kill The Bodach",
      "Finish the remaining nearby Ritual point maps",
    ],
    source: research10Source(`ConquestCapped's 1.0 Bodach guide (Dec 12), ${CC} and ${OVERGEAR}. Tablet advice from ConquestCapped's 1.0 Rite of the Nameless guide.`),
  },
  {
    id: "step-chain-vaal-temple",
    order: 27,
    phase: "masters-and-mechanics",
    title: "Vaal Temple — Architect → Atziri",
    why: "Build a path to the top rather than sprawling wide; its passives work even if you never run it.",
    description:
      "Build roads and rooms toward the top of the temple rather than sprawling wide. Its passives (Offerings to the Queen, Military Reinforcements) work even when you don't run the Temple.",
    actionItems: [
      "Run the Vaal city nodes and build a path to the top",
      "Kill the Architect",
      "Connect the Atziri Chambers and the Royal Access Chamber at the same time (rooms can bridge the gap)",
      "Collect 6 beacon charges (stores up to 60) and kill Atziri — 3 points in 1.0 (6 in 0.5.5)",
    ],
    source: video05Source(["VSeDfybR3Cc@26:21", "VSeDfybR3Cc@27:21", "yHLuC_pnFco@21:29"], {
      verified: "unverified",
      note: "Hidden: no 1.0 source found when the roadmap was re-checked on 2026-12-27.",
    }),
  },
  {
    id: "step-chain-delirium",
    order: 28,
    phase: "masters-and-mechanics",
    title: "Delirium — Grand Mirror → Simulacrum → Tangmazu",
    why: "Part 2 of Delirium is the hardest mechanic, so it goes last.",
    description:
      "Delirium's hub is the Withered Willow. A Grand Mirror spreads fog to nearby maps; a fogged map at 100% Deliriousness becomes a Simulacrum, whose 7 waves drop the Raven's Reflection for Tangmazu. Recurring Nightmares adds +30% Deliriousness and 4 more maps.",
    actionItems: [
      "Reach the Withered Willow, Delirium's hub",
      "Find a Grand Mirror: kill the map boss and its mirrored copy to spread the fog",
      "Push fogged maps to 100% Deliriousness",
      "Run the Simulacrum (7 waves) for the Raven's Reflection",
      "Take it to the Withered Willow and kill Tangmazu",
      "Clear the remaining Delirious quest maps (1 point each)",
    ],
    source: guides10Source(`ConquestCapped's 1.0 Tangmazu guide (Dec 12) and ${CC}; area from https://poe2db.tw/us/The_Raven_Trickster; Recurring Nightmares from the 1.0.1 Atlas tree data.`),
  },
  {
    id: "step-chain-abyss",
    order: 29,
    phase: "masters-and-mechanics",
    title: "Abyss — Well of Souls → Kulemak",
    why: "Finishing Abyss gives Atlas points for its own tree (3 for Kulemak in 1.0) and the Kulemak fight.",
    description:
      "Abyss's hub is the Well of Souls, east of the Refuge. Abyssal bosses drop Kulemak's Invitation; carry it into the Well of Souls and jump in to fight the Vessel of Kulemak. Balance of Power lets you pick the Abyss faction you meet.",
    actionItems: [
      "Get Kulemak's Invitation from an Abyssal boss",
      "Kill Kulemak — 3 points in 1.0 (6 in 0.5.5)",
    ],
    source: guides10Source(`${CC}, ConquestCapped's 1.0 pinnacle bosses page (Dec 11) and ${OVERGEAR}; item text from https://poe2db.tw/Kulemaks_Invitation; Balance of Power from the 1.0.1 Atlas tree data.`),
  },
  {
    id: "step-chain-breach",
    order: 30,
    phase: "masters-and-mechanics",
    title: "Breach — Monastery → Breach Colony → Xesht",
    why: "Its chain ends in Xesht, 3 Breach Atlas points per kill.",
    description:
      "Breach's hub is the Monastery of the Keepers, south of the Refuge. It That Was Tul and It That Was Esh drop the Breachlord Sac; offer it to the Dreamer beside the Genesis Tree to open the Twisted Domain and fight Xesht.",
    actionItems: [
      "Path to the Monastery of the Keepers and run its point maps",
      "Clear the hives and the Breach Colony",
      "Offer a Breachlord Sac to the Dreamer and kill Xesht",
    ],
    source: guides10Source(`${CC}, ConquestCapped's 1.0 Xesht guide (Dec 12) and ${OVERGEAR}; Sac text from https://poe2db.tw/us/Breachlord_Sac.`),
  },
  {
    id: "step-chain-expedition",
    order: 31,
    phase: "masters-and-mechanics",
    title: "Expedition — Ruins of Kingsmarch → Olroth → crater",
    why: "Expedition is the #1 farm and its chain awards Atlas points, so it pays for itself.",
    description:
      "Expedition's hub is the Ruins of Kingsmarch. Logbooks open Grand Expeditions, and Expedition keeps its own Atlas point award in 1.0 — the 3-point league pinnacle rule doesn't apply to it.",
    tips: [
      "Expedition Tablets stack 1 to 4 per map: 1 tablet = 1 Expedition, 2 = +1 Verisium Remnant and +35% density, 3 = +1 Expedition, 4 (city maps) = +1 Verisium Remnant and +35% density (two 1.0 guides agree).",
    ],
    actionItems: [
      "Get the Logbook at the Ruins of Kingsmarch and clear its Expeditions",
      "Kill Medved",
      "Kill Vorana",
      "Kill Uhtred",
      "Kill Olroth and take the Shattered Triskelion",
      "Reforge it at the Verisium Anvil and kill The Aberration",
    ],
    source: research10Source(`${CC}, ConquestCapped's 1.0 pinnacle bosses page (Dec 11), ${OVERGEAR} and ${KAMI}. Boss names from PoE2DB's Expedition page; #1 farm from the research.`),
  },

  // ─── Juiced farming ─────────────────────────────────────────────────────
  {
    id: "step-juiced-loop",
    order: 32,
    phase: "juiced-farming",
    title: "Commit to a juiced single-mechanic farming loop",
    why: "Late game pays best from one juiced mechanic with matching biomes, tablets and Master.",
    description:
      "Pick one S-tier farm (Expedition, Omen Abyss, Breach Hiveblood, Delirium/Lineage rush), match biomes and tablets to it, and pair the right Master (Hilda for boss rushes and Omen Abyss, Jado for unique/Lineage hunts, Doryani for safety and biome control).",
    actionItems: [
      "Choose one of those four farms",
      "Set biomes to match it (default loadout: Grass + Forest + Mountain or Desert)",
      "Roll Waystones: Alchemy + 2 Exalts = 6 mods = 3 tablet slots (zero revives)",
    ],
    relatedMistakeIds: ["m-master-swap", "m-burn-tablets-early"],
    source: videoSource(["2IvZ4D9b5bs@01:40", "-oMeaRoAX-o@05:20", "yHLuC_pnFco@09:14"], {
      verified: "unverified",
      note: "Hidden: no 1.0 source found when the roadmap was re-checked on 2026-12-27.",
    }),
  },
];
