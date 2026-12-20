import type { DetailText } from "@/lib/detailMode";

/**
 * Where 1.0 core Atlas points come from (PR 3). Sources: GGG 1.0.0b Hotfix 2 notes (https://pathofexile2.com/community/post/9380)
 * for repeat Arbiter awards; the 75-point count and per-source numbers are Output Lag's 1.0 Atlas guide
 * (https://outputlag.com/guides/path-of-exile-2-atlas-passive-points/, updated 2026-12-16, checked on 1.0.0c) and are
 * kept out of Basic where only one source gives them. 3 points per Arbiter kill: Output Lag and AOEAH's 1.0 Atlas guide
 * (https://www.aoeah.com/news/4955--poe-2-10-atlas-tree--map-farming-strategies-conquerors-of-wraeclast, updated 2026-12-18)
 * agree, so it shows in Basic; no GGG note through 1.0.0c gives a per-kill number.
 */
export const ATLAS_POINT_SOURCES: DetailText = {
  basic:
    "The core Atlas tree needs 75 points. Earn them by clearing Fortress maps marked with an icon, claiming Fortress quest rewards, and killing the Arbiters, again and again: each Arbiter kill gives 3 points. No single kill fills the tree. League mechanics earn their own separate points.",
  pro:
    "Core tree: 75 points (Output Lag's 1.0 Atlas count, checked on 1.0.0c). Fortress icon maps (Ancient Modifier) give 1 point each; most sit inside the Fortress and none are in City biomes. Crystalline Cores of Knowledge from Fortress quests give 5 each, claimed by right-click. Every Arbiter of Ash and Arbiter of Divinity kill gives points: GGG's 1.0.0b Hotfix 2 fixed repeat kills not paying. 3 points per kill: Output Lag and AOEAH agree, GGG hasn't published the number. Unverified: about 2 per Precursor Tower (Output Lag only) and whether repeat kills are capped. Plain and travel maps give 0. Mechanic points are a separate pool: each league tree earns its own from its quest line, and its pinnacle kill gives 3 (Expedition keeps its old award).",
};

/** Saved-progress ids of Atlas clusters that 1.0 retired. Kept so legacy exports round-trip; never rendered. */
export const RETIRED_ATLAS_CLUSTER_IDS = ["cluster-abyss-lightless-legions"] as const;
