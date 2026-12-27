import type { StepTitle } from './stepTitles'

/**
 * Campaign reward ids and titles, in play order, without the optional route zones: the companion needs only these, and importing the campaign data would
 * pull the guide text into the companion chunk. test/stepTitles.test.ts fails when this drifts from
 * src/data/campaign.ts; regenerate it from the `isRewardStep` steps of `campaignActs` then.
 */
export const CAMPAIGN_STEP_TITLES: readonly StepTitle[] = [
  { id: "campaign-a1-beira", title: "Kill Beira of the Rotten Pack in Clearfell" },
  { id: "campaign-a1-crowbell", title: "Kill The Crowbell in the Hunting Grounds" },
  { id: "campaign-a1-king-in-the-mists", title: "Kill the King in the Mists in Freythorn" },
  { id: "campaign-a1-una-lute", title: "Bring Una's Lute to Una" },
  { id: "campaign-a1-salvaging-bench", title: "Unlock the Salvaging Bench" },
  { id: "campaign-a1-candlemass", title: "Kill Candlemass in Ogham Manor" },
  { id: "campaign-a2-kabala", title: "Kill Kabala, Constrictor Queen in Keth" },
  { id: "campaign-a2-charm-altar", title: "Place both clan relics on the altar in the Valley of the Titans" },
  { id: "campaign-a2-final-letter", title: "Give Shambrin the Final Letter from Deshar" },
  { id: "campaign-a2-garukhan-shrine", title: "Pray at the Sisters of Garukhan shrine" },
  { id: "campaign-a3-silverfist", title: "Kill Mighty Silverfist in the Jungle Ruins" },
  { id: "campaign-a3-venom-crypts", title: "Bring the venom from the Venom Crypts to Servi" },
  { id: "campaign-a3-ignagduk", title: "Kill Ignagduk, the Bog Witch in the Azak Bog" },
  { id: "campaign-a3-blackjaw", title: "Kill Blackjaw in Jiquani's Machinarium" },
  { id: "campaign-act3-reforge-bench", title: "Unlock the Forgemaster's Bench" },
  { id: "campaign-a3-sacrificial-heart", title: "Offer a Sacrificial Heart in Aggorat" },
  { id: "campaign-a4-omniphobia", title: "Kill Omniphobia, Fear Manifest at Journey's End" },
  { id: "campaign-a4-navali-gift", title: "Find Navali's gift in the Silent Hall" },
  { id: "campaign-a4-tattoos", title: "Pass the three Tests of Strength in the Halls of the Dead" },
  { id: "campaign-a4-yama", title: "Kill Yama the White and meet Hinekora" },
  { id: "campaign-a4-kaimana", title: "Bring the Great White One's fin to Kaimana" },
  { id: "campaign-a4-goddess-of-justice", title: "Pray to the Goddess of Justice in the Abandoned Prison" },
  { id: "campaign-a5-cisterns", title: "The Cisterns: kill the Vermin Lord and claim the vial" },
  { id: "campaign-a5-grand-arena", title: "The Grand Arena: kill Thrax and return Veronica" },
  { id: "campaign-a5-blighted-crypt", title: "Blighted Crypt: destroy the Heart of the Blight" },
  { id: "campaign-a5-den-of-pleasure", title: "Den of Pleasure: kill Armando, the Showman" },
  { id: "campaign-a6-oriana", title: "Kill Oriana, the Fractured" },
  { id: "campaign-a6-doryani", title: "Speak to Doryani in The Ziggurat Refuge" },
]
