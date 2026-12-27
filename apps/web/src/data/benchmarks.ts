import type { BenchmarkGate } from "@/lib/types";
import { guides10Source, research10Source, strategySource, videoSource } from "./sourceMeta";

export const benchmarkGates: BenchmarkGate[] = [
  {
    id: "b-t11-gear-floor",
    label:
      "Stop at T11 to gear up and cap resistances. Higher tiers drop better loot but are riskier.",
    severity: "hard-gate",
    appliesBeforeStepId: "step-t11-park",
    source: research10Source("T11 as the gearing tier and 75% resistances from the research (Overgear and ConquestCapped 1.0 guides)."),
  },
  {
    id: "b-waystone-5mod",
    label:
      "Stop Waystones at 5 modifiers: a 6th leaves the map without a revive.",
    severity: "soft-guideline",
    source: guides10Source("ConquestCapped's 1.0 endgame guide (Dec 12) and EZG's 1.0 endgame guide (Dec 24)."),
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
    source: strategySource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "b-enigma-t10",
    label: "Enigma Chambers require Tier 10 Waystones minimum.",
    severity: "hard-gate",
    source: research10Source("Overgear's endgame progression guide (Dec 18)."),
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
    source: research10Source("Overgear's endgame progression guide (Dec 18)."),
  },
  {
    id: "b-ascendancy-3-at-70",
    label: "Do your 3rd Ascendancy at about level 70, a little over-levelled to be safe.",
    severity: "soft-guideline",
    source: research10Source("1.0 guides checked for the research still give about level 70."),
  },
  {
    id: "b-honour-75",
    label:
      "Bring relics for 75% Honour Resistance to the Ascendancy trial. Losing Honour fails it.",
    severity: "hard-gate",
    source: research10Source("1.0 guides checked for the research still say to bring 75% Honour Resistance."),
  },
  {
    id: "b-divinity-t15",
    label:
      "Clear T15 comfortably before the second Arbiter of Divinity. It's tougher than the first.",
    severity: "soft-guideline",
    source: videoSource(["5Vp_3gUFbwI@07:39"], { verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
];
