import type { CommonMistake } from "@/lib/types";
import {
  atlasSource,
  digestSource,
  strategySource,
  video05Source,
  videoSource,
} from "./sourceMeta";

export const commonMistakes: CommonMistake[] = [
  {
    id: "m-defenses-before-tiers",
    title: "Pushing map tiers before defenses are ready",
    description:
      "Endgame is a survival check, not just a DPS check — gear resistances and life before chasing higher Waystone tiers.",
    appliesToStage: ["roadmap", "dashboard"],
    source: strategySource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-spread-atlas-points",
    title: "Spreading Atlas points across multiple mechanics",
    description:
      "The good nodes sit deep in each sub-tree. Finish one mechanic before starting another.",
    appliesToStage: ["roadmap", "atlas"],
    source: strategySource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-ignore-waystone-sustain",
    title: "Ignoring Waystone sustain",
    description:
      "Spending every good Waystone without securing sustain nodes/backups stalls your progression entirely.",
    appliesToStage: ["roadmap"],
    source: strategySource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-rush-t15",
    title: "Rushing T15 before your gear is ready",
    description:
      "Gear up at T11 first. Higher tiers drop better loot, but only pay off if you still clear quickly.",
    appliesToStage: ["roadmap"],
    source: video05Source(["VSeDfybR3Cc@09:07", "uMHfOL8sT6I@03:03"], { verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-skip-fortress",
    title: "Skipping Fortress progression",
    description:
      "The Precursor Fortress is your Atlas-point engine, not a side mechanic — don't neglect it in favor of farming loops.",
    appliesToStage: ["roadmap", "atlas"],
    source: atlasSource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-master-swap",
    title: "Not swapping Masters per activity",
    description:
      "Running empty maps without the right Master (Jado/Doryani/Hilda) for the activity wastes monster-scaling and reward nodes.",
    appliesToStage: ["dashboard"],
    source: strategySource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-burn-tablets-early",
    title: "Burning good tablets before towers/Atlas are ready",
    description:
      "Mixing tablet types across mechanics in one session, or spending high-roll tablets before your setup can use them, wastes their value.",
    appliesToStage: ["atlas", "dashboard"],
    source: strategySource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-overstack-rarity",
    title: "Over-stacking rarity at the cost of damage/defense",
    description:
      "On high-level gear, Runic Ward replaces some of your defences instead of adding to them.",
    appliesToStage: ["dashboard"],
    source: strategySource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-corrupt-last-map",
    title: "Corrupting your last good T15",
    description:
      "Only corrupt surplus Waystones — Vaal Orb corruption has under a 5% success chance to reach T16 and can downgrade to T14.",
    appliesToStage: ["dashboard"],
    source: strategySource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-difficulty-nodes",
    title: "Taking multi-choice Atlas nodes that raise difficulty beyond your build",
    description:
      "These nodes give more loot but tougher monsters. Skip them if your build struggles.",
    appliesToStage: ["atlas"],
    source: atlasSource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-golden-rule-tablets-while-questing",
    title: "Running a mechanic's own tablets while questing it",
    description:
      "Tablets add more of a mechanic and slow its quest. Finish the quest first, then juice.",
    appliesToStage: ["atlas", "roadmap"],
    relatedMechanics: ["abyss", "breach"],
    source: atlasSource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-atlas-trap-nodes",
    title: "Taking Atlas trap nodes (no respec)",
    description:
      "Atlas points can't be refunded. Check the Traps tab on the Atlas page before you spend one.",
    appliesToStage: ["atlas", "roadmap"],
    relatedMechanics: ["abyss", "breach"],
    source: videoSource(["uMHfOL8sT6I@07:37", "uMHfOL8sT6I@08:23", "5Vp_3gUFbwI@09:12"], { verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-clearing-maps-pre-atlas",
    title: "Full-clearing maps before the Atlas is unlocked",
    description:
      "Mechanics are weak without Atlas points. Boss-rush every map (Essences and Shrines only) while you path to the Fortress icon maps and quest objectives that give core points in 1.0.",
    appliesToStage: ["roadmap"],
    source: videoSource(["5Vp_3gUFbwI@01:31", "uMHfOL8sT6I@04:35"], { verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-clearing-fortress-nodes",
    title: "Running individual Fortress nodes",
    description:
      "Only path to quest objectives and Fortress maps marked with an icon. In 1.0 only those give core Atlas points, and the Fortress is no longer completed for you.",
    appliesToStage: ["roadmap", "atlas"],
    source: video05Source(["jOU2zNgLxJ0@02:15", "VSeDfybR3Cc@05:03"], { verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-quest-divinity-expectation",
    title: "Expecting the first Arbiter of Divinity kill to unlock the Atlas",
    description:
      "The first kill doesn't unlock the full tree. In 0.5.5 a second kill did; in 1.0 no kill does. Each kill gives some Atlas points, and the rest of the 75 come from Fortress icon maps and quest rewards.",
    appliesToStage: ["roadmap", "atlas"],
    source: videoSource(["uMHfOL8sT6I@05:20", "5Vp_3gUFbwI@07:39"], { verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-boss-before-mechanic",
    title: "Killing the boss before finishing a mechanic point map",
    description:
      "On Atlas-point maps, finish the mechanic before the boss, or the point may not count.",
    appliesToStage: ["roadmap"],
    source: video05Source(["zMFBAr1a6SA@14:11", "zMFBAr1a6SA@16:14"], { verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-lineage-nodes-late",
    title: "Running anomaly maps before taking the Lineage Support nodes",
    description:
      "Allocate the anomaly-map Lineage Support drop nodes before any Jado anomaly map — Lineage gems are expensive and the nodes can double the drop.",
    appliesToStage: ["atlas", "roadmap"],
    source: video05Source(["VSeDfybR3Cc@21:17", "lsu7-ITJe_M@17:08"], { verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-alch-low-tiers",
    title: "Juicing Waystones while you're still unlocking the Atlas",
    description:
      "Extra mods add little loot while you boss-rush and cost revives. Save Rare Waystones for Powerful Boss nodes.",
    appliesToStage: ["roadmap"],
    source: videoSource(["uMHfOL8sT6I@03:49", "5Vp_3gUFbwI@02:18"], { verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "m-ritual-tablets-during-bodach-parts",
    title: "Running Ritual tablets during the Bodach body-part maps",
    description:
      "While collecting the 5 body parts for The Bodach, run the chosen maps without Ritual tablets — they can get in the way of the quest drop.",
    appliesToStage: ["roadmap"],
    relatedMechanics: ["ritual"],
    source: digestSource("Only the web digest says this. The 2026-12-24 research found the opposite: tablets don't block the drop."),
  },
];
