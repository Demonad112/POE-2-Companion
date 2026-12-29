import type { AtlasTrapNode } from "@/lib/types";
import { digestSource, videoSource } from "./sourceMeta";

const TREE_1_0_NOTE =
  "Node name and effect verified against the 1.0 Atlas tree (https://poe2db.tw/data/atlas-skill-tree/1.0/data_us.json, fetched 2026-12-18).";

/**
 * Atlas nodes that hurt more than they help. Atlas points can't be refunded,
 * so this list is shown before the allocation flow. Video-sourced entries come
 * first; web-digest-only entries are flagged unverified.
 *
 * Removed in 1.0 Atlas tree overhaul (no longer in atlas-tree.json):
 * Man Trap, Survival of the Fittest, Escalating Rivalry (flee effect moved to
 * Uncommon Alliances), Mysterious Transference, Worthy Hunter. Armaments of Evil left the list on 2026-12-24: 1.0.1
 * made it a choice of three effects.
 */
export const atlasTrapNodes: AtlasTrapNode[] = [
  {
    id: "trap-reactive-hive-breach",
    treeNodes: ["Reactive Hiveseeding"],
    node: "Reactive Hiveseeding",
    affects: "Breach",
    problem:
      "10% chance for a completed Breach to add a Breach Hive to nearby maps. Before 1.0.0c a Hive kept Unstable Breaches out; since 1.0.0c they can spawn in the same map. GGG's note doesn't say whether a Hive still wastes Breach Tablet charges.",
    avoidIf: "Always, unless you deliberately farm hives",
    severity: "avoid",
    group: 1,
    source: videoSource(["uMHfOL8sT6I@09:09"], {
      asOfPatch: "1.0",
      note: `${TREE_1_0_NOTE} ConquestCapped's 1.0 Atlas and Breach farming guides (Dec 12) also say skip it. The tablet-charge detail is from the 0.5.5 soft-brick thread. GGG's 1.0.0c notes (https://pathofexile2.com/community/post/12865) let Unstable Breaches spawn alongside Breach Hives.`,
    }),
  },
  {
    id: "trap-gold-found",
    node: "Small 'increased gold found' nodes (×3)",
    affects: "Currency drops",
    problem:
      "May slightly reduce raw currency (gold conversion) — unproven and small if real. There's no downside to pathing around them.",
    avoidIf: "Optional — path around them if convenient",
    severity: "optional",
    group: 2,
    source: videoSource(["uMHfOL8sT6I@09:55", "5Vp_3gUFbwI@09:12"]),
  },
  {
    id: "trap-lost-architect",
    treeNodes: ["The Lost Architect"],
    node: "The Lost Architect",
    affects: "Vaal Temple",
    problem:
      "Adds Zantipi's Medallion to the Temple medallion pool, diluting the drops you need for Snaking or hybrid layouts.",
    avoidIf: "You run a Snaking or hybrid Vaal Temple layout",
    severity: "avoid",
    group: 1,
    source: {
      ...digestSource(
        `Only the web digest (a Reddit 'soft brick nodes' thread) lists this; no creator video covers it. ${TREE_1_0_NOTE} Calling it a trap is the digest's judgement.`
      ),
      asOfPatch: "1.0",
    },
  },
  {
    id: "trap-uncommon-alliances",
    treeNodes: ["Uncommon Alliances"],
    node: "Uncommon Alliances",
    affects: "Rogue Exiles",
    problem:
      "Rogue Exiles have a 5% chance to flee to an adjacent map and upgrade their equipment, risking lost Wisp/Abyss loot.",
    problemPro:
      "Rogue Exiles have a 5% chance to flee to an adjacent map and upgrade their equipment (inherited from removed 0.5.5 node Escalating Rivalry), risking lost Wisp/Abyss loot.",
    avoidIf: "You rely on Rogue Exile or Azmeri Wisp loot",
    severity: "avoid",
    group: 1,
    source: {
      ...digestSource(
        `Only the web digest lists the exile-flee risk; no creator video covers it. ${TREE_1_0_NOTE} In 1.0, Uncommon Alliances carries the 5% flee mod formerly on Escalating Rivalry.`
      ),
      asOfPatch: "1.0",
    },
  },
  {
    id: "trap-hunt-the-apex",
    treeNodes: ["Light of the Draíocht"],
    node: "Light of the Draíocht",
    affects: "Azmeri Spirits / map bosses",
    problem:
      "Azmeri Spirits may possess map bosses, making high-tier bosses much deadlier.",
    problemPro:
      "Azmeri Spirits may possess map bosses (renamed from 0.5.5's Hunt the Apex), making high-tier bosses much deadlier.",
    avoidIf: "Your build struggles with T14+ bosses",
    severity: "situational",
    group: 3,
    source: {
      ...digestSource(
        `Only the web digest lists this; no creator video covers it. ${TREE_1_0_NOTE} Renamed from Hunt the Apex in 1.0; calling it a trap is the digest's judgement.`
      ),
      asOfPatch: "1.0",
    },
  },
  {
    id: "trap-bring-me-your-leader",
    treeNodes: ["Bring Forth the Unseen"],
    node: "Bring Forth the Unseen",
    affects: "Ritual",
    problem:
      "Ritual Altars have a 15% chance to be built on Summoning Circles, summoning an additional boss when activated. ConquestCapped's 1.0 Ritual guide says take it, since bosses are the richest revives.",
    problemPro:
      "Ritual Altars have a 15% chance to be built on Summoning Circles, summoning an additional boss when activated (replaces 0.5.5's Bring Me Your Leader). ConquestCapped's 1.0 Ritual guide says take it, since bosses are the richest revives.",
    avoidIf: "Only if your build can't handle extra bosses in a confined Ritual circle",
    severity: "situational",
    group: 3,
    source: {
      ...digestSource(
        `Only the web digest lists this; no creator video covers it. ${TREE_1_0_NOTE} Replaces Bring Me Your Leader in 1.0; calling it a trap is the digest's judgement.`
      ),
      asOfPatch: "1.0",
    },
  },
  {
    id: "trap-living-metal",
    treeNodes: ["Symbiotic Strongboxes"],
    node: "Symbiotic Strongboxes",
    affects: "Azmeri Spirits / Strongboxes",
    problem:
      "Azmeri Spirits may seek out and possess Strongboxes instead of monsters, pulling them away from packs and bosses.",
    problemPro:
      "Azmeri Spirits may seek out and possess Strongboxes instead of monsters (replaces 0.5.5's Living Metal), pulling them away from packs and bosses.",
    avoidIf: "You want Spirits on monsters",
    severity: "situational",
    group: 2,
    source: {
      ...digestSource(
        `Only the web digest lists this; no creator video covers it. ${TREE_1_0_NOTE} Replaces Living Metal in 1.0; calling it a trap is the digest's judgement.`
      ),
      asOfPatch: "1.0",
    },
  },
  {
    id: "trap-childhood-fears",
    treeNodes: ["I know your childhood fears..."],
    node: "I know your childhood fears...",
    affects: "Delirium",
    problem:
      "Monsters drop 25% more Liquid Emotions, and 20% of those found are Ancient. ConquestCapped's 1.0 Delirium guide says take it, since Ancient Emotions sell to jewel crafters.",
    avoidIf: "You want only ordinary Liquid Emotions",
    severity: "optional",
    group: 2,
    source: {
      ...digestSource(
        `Only the 0.5.5 endgame update spec lists this; no creator video covers it. ${TREE_1_0_NOTE}`
      ),
      asOfPatch: "1.0",
    },
  },
];
