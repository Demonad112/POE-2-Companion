import type { PlayerStage } from "./types";

export interface StageOption {
  id: PlayerStage;
  title: string;
  blurb: string;
  /** Where choosing this stage sends the player, when it should leave the page. */
  goto?: string;
}

/** The four "Where are you right now?" cards, in play order. */
export const STAGES: readonly StageOption[] = [
  { id: "new", title: "I'm brand new", blurb: "Pick a class and an easy build.", goto: "/start" },
  { id: "campaign", title: "In the campaign", blurb: "Acts 1 to 6: what to do in each one." },
  { id: "maps", title: "Just reached maps", blurb: "Atlas, Waystones and your first bosses." },
  { id: "farming", title: "Farming", blurb: "Tune your build and your loop." },
];

export const stageTitle = (id: PlayerStage | null): string | undefined => STAGES.find((s) => s.id === id)?.title;
