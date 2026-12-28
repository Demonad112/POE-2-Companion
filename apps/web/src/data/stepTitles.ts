/**
 * Checklist step ids and titles, in play order: the companion's tip needs only these, and importing the roadmap would
 * pull every step's body into the companion chunk. test/stepTitles.test.ts fails when this drifts from
 * src/data/roadmap.ts (via lib/roadmapOrder); regenerate it from `orderedSteps` then.
 */
export interface StepTitle {
  id: string
  title: string
}

export const STEP_TITLES: readonly StepTitle[] = [
  { id: "step-campaign-end", title: "Open your first map from the Ziggurat Refuge" },
  { id: "step-atlas-rules", title: "Know the three rules of the Atlas rush" },
  { id: "step-waystone-engine", title: "Run the Waystone engine" },
  { id: "step-precursor-tower", title: "Rush the first Precursor Tower → Ancient Gateway → Burning Monolith" },
  { id: "step-gateways", title: "Light both Gateway beacons" },
  { id: "step-enigma-chambers", title: "Enigma Chambers → Weathered + Ancient Crisis Fragments" },
  { id: "step-sustain-cluster", title: "Allocate the sustain/tablet-unlock cluster" },
  { id: "step-arbiter-of-ash", title: "Kill Arbiter of Ash (quest version)" },
  { id: "step-t11-park", title: "Grind T11 as the key gearing checkpoint" },
  { id: "step-find-halls", title: "Quest Halls: Matriarch Hall + Patriarch Hall" },
  { id: "step-kill-divinity", title: "Kill the quest Arbiter of Divinity" },
  { id: "step-memory-forks", title: "Allocate the top-of-tree passives and memory forks" },
  { id: "step-repeat-divinity-loop", title: "Hunt one Matriarch + Patriarch pair for each repeat kill" },
  { id: "step-cardinal-device", title: "Repeat the Arbiter of Divinity for more Atlas points" },
  { id: "step-chain-doryani", title: "Master: Doryani — corrupted nexuses" },
  { id: "step-chain-jado", title: "Master: Jado — Sealed Vault and anomaly maps" },
  { id: "step-chain-ritual", title: "Ritual — King in the Mists → The Bodach" },
  { id: "step-chain-delirium", title: "Delirium — Grand Mirror → Simulacrum → Tangmazu" },
  { id: "step-chain-abyss", title: "Abyss — Well of Souls → Kulemak" },
  { id: "step-chain-breach", title: "Breach — Monastery → Breach Colony → Xesht" },
  { id: "step-chain-expedition", title: "Expedition — Ruins of Kingsmarch → Olroth → crater" },
]
