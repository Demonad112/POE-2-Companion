import type { BenchmarkGate } from "@/lib/types";
import { atlasSource, research10Source, strategySource, video05Source, videoSource } from "./sourceMeta";

export const benchmarkGates: BenchmarkGate[] = [
  {
    id: "b-t11-gear-floor",
    label:
      "Stop at T11 to gear up and cap resistances. Higher tiers drop better loot but are riskier.",
    severity: "hard-gate",
    appliesBeforeStepId: "step-t11-park",
    source: strategySource(),
  },
  {
    id: "b-waystone-5mod",
    label:
      "Keep 5-mod Waystones coming before you invest in a league mechanic.",
    severity: "soft-guideline",
    source: strategySource(),
  },
  {
    id: "b-pinnacle-readiness",
    label:
      "Cap your elemental resistances at 75% before pinnacle bosses.",
    severity: "hard-gate",
    source: research10Source("75% is the default cap in 1.0. No 1.0 guide gives a life figure."),
  },
  {
    id: "b-level85-ascendancy",
    label:
      "Reach level 85 and finish your 4th Ascendancy before the Arbiter of Divinity.",
    severity: "hard-gate",
    source: strategySource(),
  },
  {
    id: "b-enigma-t10",
    label: "Enigma Chambers require Tier 10 Waystones minimum.",
    severity: "hard-gate",
    source: atlasSource(),
  },
  {
    id: "b-waystone-breakpoints",
    label:
      "Quest Waystones: T5+ for Gateways, T10+ for Enigma Chambers, T15+ for Halls. Keep a spare.",
    severity: "soft-guideline",
    source: research10Source("Overgear's endgame progression guide (Dec 18)."),
  },
  {
    id: "b-gateway-t5",
    label: "The East Gateway needs a T5+ Waystone — reforge 3→1 if you don't have one.",
    severity: "hard-gate",
    source: videoSource(["5Vp_3gUFbwI@04:35"]),
  },
  {
    id: "b-ascendancy-3-at-70",
    label: "Do your 3rd Ascendancy at about level 70, a little over-levelled to be safe.",
    severity: "soft-guideline",
    source: video05Source(["VSeDfybR3Cc@06:03"]),
  },
  {
    id: "b-honour-75",
    label:
      "Bring relics for 75% Honour Resistance to the Ascendancy trial. Losing Honour fails it.",
    severity: "hard-gate",
    source: video05Source(["VSeDfybR3Cc@06:03"]),
  },
  {
    id: "b-divinity-t15",
    label:
      "Clear T15 comfortably before the second Arbiter of Divinity. It's tougher than the first.",
    severity: "soft-guideline",
    source: videoSource(["5Vp_3gUFbwI@07:39"]),
  },
];
