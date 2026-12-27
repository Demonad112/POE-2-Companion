import { choiceNote } from "@/components/campaign/rewardLabels";
import { campaignActs, type CampaignStep } from "@/data/campaign";

/** Longer card text, straight from the campaign guide. It pulls the whole guide in, so Home must not import this file. */
const STEPS = new Map<string, CampaignStep>(campaignActs.flatMap((a) => a.steps.map((s) => [s.id, s])));

/** One or two sentences on how to earn the card. */
export const cardHow = (id: string): string => STEPS.get(id)?.description ?? "";

/** The one tip a player needs before the choice, if the guide has one. */
export function cardTip(id: string): string | undefined {
  const step = STEPS.get(id);
  return step?.coreTips?.map((i) => step.tips?.[i]).join(" ") || undefined;
}

/** Whether and where the picked bonus can be changed later. Undefined for a card with no pick. */
export function pickNote(id: string): string | undefined {
  const choice = STEPS.get(id)?.choice;
  return choice && choiceNote(choice);
}

/** What to do, short enough for the Next card at the top of the Reliquary. The guide's own text is `cardHow`. */
const DO: Readonly<Record<string, string>> = {
  "campaign-a1-beira": "Kill Beira, then use the wolf head.",
  "campaign-a1-crowbell": "Kill The Crowbell in the side area.",
  "campaign-a1-king-in-the-mists": "Light the altars, then use the skull.",
  "campaign-a1-una-lute": "Find the lute and bring it to Una.",
  "campaign-a1-candlemass": "Kill Candlemass, then use the Essence.",
  "campaign-a2-kabala": "Kill Kabala and take her clan relic.",
  "campaign-a2-charm-altar": "Put both clan relics on the altar.",
  "campaign-a2-final-letter": "Loot the letter, give it to Shambrin.",
  "campaign-a2-garukhan-shrine": "Pray at the Garukhan shrine.",
  "campaign-a3-silverfist": "Find and kill Mighty Silverfist.",
  "campaign-a3-venom-crypts": "Take the venom to Servi, pick a bonus.",
  "campaign-a3-ignagduk": "Kill Ignagduk, then use the Gemrot Skull.",
  "campaign-a3-blackjaw": "Kill Blackjaw, then use the Flame Core.",
  "campaign-a3-sacrificial-heart": "Place a heart on the blood altar.",
  "campaign-a4-omniphobia": "Kill Omniphobia, then talk to Tujen.",
  "campaign-a4-navali-gift": "Find the Silent Hall, take the gift.",
  "campaign-a4-tattoos": "Pass three tests, pick three tattoos.",
  "campaign-a4-yama": "Kill Yama, give Navali the coin.",
  "campaign-a4-kaimana": "Kill the shark, bring Kaimana the fin.",
  "campaign-a4-goddess-of-justice": "Use the statue in the Chapel.",
  "campaign-a5-cisterns": "Kill the Vermin Lord, drink the vial.",
  "campaign-a5-grand-arena": "Kill Thrax, then bring Veronica back.",
  "campaign-a5-blighted-crypt": "Destroy the Heart, use the skull.",
  "campaign-a5-den-of-pleasure": "Kill Armando, then read the book.",
  "campaign-a6-oriana": "Finish three dreams, then kill Oriana.",
  "campaign-a6-doryani": "Kill The Beast, then see Doryani.",
};

export const cardDo = (id: string): string => DO[id] ?? "";
