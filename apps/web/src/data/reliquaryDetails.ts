import { choiceNote } from "@/components/campaign/rewardLabels";
import { campaignActs, type CampaignStep } from "@/data/campaign";

/** Longer card text, straight from the campaign guide. It pulls the whole guide in, so Home must not import this file. */
const STEPS = new Map<string, CampaignStep>(campaignActs.flatMap((a) => a.steps.map((s) => [s.id, s])));

/** One or two sentences on how to earn the card. */
export const cardHow = (id: string): string => STEPS.get(id)?.description ?? "";

/** Whether and where the picked bonus can be changed later. Undefined for a card with no pick. */
export function pickNote(id: string): string | undefined {
  const choice = STEPS.get(id)?.choice;
  return choice && choiceNote(choice);
}
