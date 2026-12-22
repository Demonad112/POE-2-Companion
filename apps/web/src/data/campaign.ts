import type { SourceRef } from "@/lib/types";

/**
 * Campaign checklist content (F5), rebuilt for 1.0.
 *
 * Each act lists the steps you can actually claim: one step per permanent reward (26 in all, plus two bench
 * unlocks), and in Act 5 one step per zone of the main route (18 zones; the four reward zones carry their reward).
 * Generic leveling advice lives in the act's `tips`, not as steps.
 *
 * Verification bar: a step is `confirmed` when two or more 1.0 sources agree (named in `sources`). Anything with
 * fewer stays `unverified`. Level targets stay out: they are community advice, not game data, so `levelTarget`
 * remains undefined and the level checkpoint shows the placeholder.
 *
 * Step ids are the localStorage keys for progress. Keep them stable and only append. The 0.x generic steps were
 * retired in the 1.0 rebuild; their ids are listed in `RETIRED_STEP_IDS` so stored ticks on them are ignored.
 *
 * Data shape (consumed by the tracker UI):
 * - `CampaignStep.rewards`: zero or more `Reward`s. Sum them with `sumRewards()`.
 * - `CampaignStep.choice`: the options of a choice reward and whether 1.0 lets you change it later.
 * - `CampaignAct.resistancePenalty`: the elemental resistance penalty in force during the act (shown on the resistance card).
 * - `CampaignStep.zone` / `areaLevel` / `waypoint` / `town`: where the step happens (Act 5 route rows always set these).
 * - `CampaignStep.tier`: `required` for the main route, `detour` for an optional side area or side task.
 */

export type CheckpointKind = "level" | "resistance" | "spirit";

export interface Checkpoint {
  kind: CheckpointKind;
  label: string;
  /** Undefined until there is a sourced value; rendered as a placeholder. Derived from the act's rewards and penalty. */
  text?: string;
}

export type Element = "cold" | "lightning" | "fire";

/**
 * One permanent stat a step grants. `passive-points` are weapon set passive points. `life` is flat maximum Life,
 * `life-percent` and `mana-percent` are increased maximum Life and Mana. `bench` is a crafting bench unlock.
 */
export type Reward =
  | { kind: "passive-points"; amount: number }
  | { kind: "spirit"; amount: number }
  | { kind: "resistance"; element: Element; amount: number }
  | { kind: "life"; amount: number }
  | { kind: "life-percent"; amount: number }
  | { kind: "mana-percent"; amount: number }
  | { kind: "charm-slot"; amount: number }
  | { kind: "bench"; bench: "salvaging" | "forgemaster" };

export interface RewardChoice {
  options: string[];
  /**
   * `yes` when two or more 1.0 sources say it can be changed later, `no` when an in-game check showed it can't,
   * `unverified` when the sources disagree and nobody has checked.
   */
  changeable: "yes" | "no" | "unverified";
  /** Where you change it, when the sources say. */
  changeWhere?: string;
}

export interface CampaignStep {
  /** Always prefixed `campaign-`. */
  id: string;
  title: string;
  description: string;
  why: string;
  tips?: string[];
  /** Indexes into `tips` shown in Basic mode; every other tip (sources, history, conflicts) is Pro only. */
  coreTips?: number[];
  verified: SourceRef["verified"];
  zone?: string;
  /** Monster level of the zone. Set when two sources agree, or on an `unverified` row from one dated 1.0 source. */
  areaLevel?: number;
  waypoint?: boolean;
  /** The act's town hub (no area level). */
  town?: boolean;
  tier?: "required" | "detour";
  rewards?: Reward[];
  choice?: RewardChoice;
  /** Short names of the sources that back this row. */
  sources?: string[];
  /** Sourced reference pages shown beside the step. Reading material only: never an objective, never counted. */
  links?: StepLink[];
}

/** A reference page next to a step: who published it and the date it was checked against 1.0. */
export interface StepLink {
  label: string;
  href: string;
}

export interface CampaignAct {
  act: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  newIn?: "1.0";
  /** [min, max] character level. Undefined: level targets are advice, not game data, and are left out. */
  levelTarget?: [number, number];
  checkpoints: Checkpoint[];
  steps: CampaignStep[];
  /** Short general tips for the act (the old generic advice steps, folded down). */
  tips?: string[];
  /** Direct campaign guide for the act’s reward hand-ins. */
  rewardGuide?: { label: string; href: string };
  /** The one common mistake this act. */
  mistake?: string;
  /**
   * Elemental (fire, cold, lightning) resistance penalty in force during the act, in percent. 0 in Act 1, then 10 more
   * for each new act. Set from `RESISTANCE_PENALTY`; chaos resistance has no penalty.
   */
  resistancePenalty: number;
  source: SourceRef;
}

/** The three permanent-stat guides that agree on every reward row (checked Dec 11 to 15, 2026). */
const REWARD_SOURCES = ["ConquestCapped", "Outputlag", "GameClubz"];
/** Act 5 zones, levels, waypoints and bosses: poe2db's area list and ConquestCapped's Act 5 route agree. */
const ROUTE_SOURCES = ["poe2db", "ConquestCapped"];
/**
 * Act 6 zones, levels and bosses: poe2db's zone pages (read Dec 22, 2026) and ConquestCapped's 1.0 Act 6 page
 * (Dec 12, 2026) agree. poe2db labels these zones "Act: Interlude" (ids G6_…), not Act 6, so the act and the order
 * come from ConquestCapped.
 */
const ACT6_ROUTE_SOURCES = ["poe2db", "ConquestCapped"];

/** GameRiv's 1.0 Act 5 bonus list (Dec 13, 2026): all four Act 5 rewards with amounts, zones and hand-ins. */
const ACT5_BONUS_LINK: StepLink = { label: "GameRiv: Act 5 permanent bonuses (1.0, Dec 13)", href: "https://gameriv.com/path-of-exile-2-act-5-permanent-bonuses/" };
/** GameRiv's 1.0 Act 6 bonus list (Dec 14, 2026): Oriana confirmed, Doryani +2 listed (it called it reported). */
const ACT6_BONUS_LINK: StepLink = { label: "GameRiv: Act 6 permanent bonuses (1.0, Dec 14)", href: "https://gameriv.com/path-of-exile-2-act-6-permanent-bonuses/" };

/**
 * Elemental resistance penalty by act: -10% for each new act (none in Act 1, -50% in Act 6) and -60% from area level 65,
 * the endgame maps. Chaos has no penalty. ConquestCapped Resistances (1.0, Dec 13, 2026) gives the table; the Conquerors
 * of Wraeclast guide (-10% per act) and the Novice roadmap (-60% after the campaign) agree.
 */
export const RESISTANCE_PENALTY = { byAct: { 1: 0, 2: 10, 3: 20, 4: 30, 5: 40, 6: 50 }, endgame: 60, endgameAreaLevel: 65 } as const;

const guides = (note: string): SourceRef => ({ sourceDoc: "guides-1.0", asOfPatch: "1.0", verified: "confirmed", note });

const reward = (step: Omit<CampaignStep, "verified" | "sources" | "tier"> & Partial<Pick<CampaignStep, "tier">>): CampaignStep => ({
  tier: "required",
  ...step,
  verified: "confirmed",
  sources: REWARD_SOURCES,
});

const points = (amount = 2): Reward => ({ kind: "passive-points", amount });

/** A reward row with one more source on top of the three reward guides (e.g. an in-game check of a choice). */
const withSources = (extra: string[], step: Parameters<typeof reward>[0]): CampaignStep => {
  const row = reward(step);
  return { ...row, sources: [...(row.sources ?? []), ...extra] };
};

const route = (step: Omit<CampaignStep, "verified" | "sources">): CampaignStep => ({
  ...step,
  verified: "confirmed",
  sources: ROUTE_SOURCES,
});

/** An Act 6 route zone: two sources agree on it, so confirmed. */
const act6Route = (step: Omit<CampaignStep, "verified" | "sources" | "tier">): CampaignStep => ({
  tier: "required",
  ...step,
  verified: "confirmed",
  sources: ACT6_ROUTE_SOURCES,
});

/** A route zone that also holds a permanent reward: backed by both the route and the reward sources. */
const routeReward = (step: Omit<CampaignStep, "verified" | "sources">): CampaignStep => ({
  ...route(step),
  sources: [...REWARD_SOURCES, "poe2db"],
});

type ActInput = Omit<CampaignAct, "resistancePenalty">;

const actsInput: ActInput[] = [
  {
    act: 1,
    title: "Act 1",
    checkpoints: [],
    steps: [
      reward({
        id: "campaign-a1-beira",
        title: "Kill Beira of the Rotten Pack in Clearfell",
        zone: "Clearfell",
        description: "Beira is north of the start of Clearfell. Use the Head of the Winter Wolf she drops to claim the reward.",
        why: "+10% Cold Resistance, permanent.",
        rewards: [{ kind: "resistance", element: "cold", amount: 10 }],
      }),
      reward({
        id: "campaign-a1-crowbell",
        title: "Kill The Crowbell in the Hunting Grounds",
        zone: "The Hunting Grounds",
        description: "The Crowbell sits in a side area of the Hunting Grounds.",
        why: "+2 weapon set passive points.",
        rewards: [points()],
      }),
      reward({
        id: "campaign-a1-king-in-the-mists",
        title: "Kill the King in the Mists in Freythorn",
        zone: "Freythorn",
        description: "Activate the Ritual altars to open the King in the Mists, then use the Gembloom Skull he drops.",
        why: "+30 Spirit, permanent.",
        rewards: [{ kind: "spirit", amount: 30 }],
      }),
      reward({
        id: "campaign-a1-una-lute",
        title: "Bring Una's Lute to Una",
        zone: "Ogham Farmlands",
        description: "Find Una's Lute in the Ogham Farmlands and hand it to Una.",
        why: "+2 weapon set passive points.",
        rewards: [points()],
      }),
      {
        id: "campaign-a1-salvaging-bench",
        title: "Unlock the Salvaging Bench",
        zone: "Ogham Village",
        description: "Bring Renly his Smithing Tools from Ogham Village to unlock the Salvaging Bench.",
        why: "Salvage old socketed or quality gear for materials.",
        tips: ["In 1.0, Renly starts Finding the Forge after you heal the Hooded One in Clearfell."],
        tier: "required",
        verified: "confirmed",
        sources: ["GGG 1.0.0 patch notes", "esports.gg Finding the Forge (Dec 2026)"],
        rewards: [{ kind: "bench", bench: "salvaging" }],
      },
      reward({
        id: "campaign-a1-candlemass",
        title: "Kill Candlemass in Ogham Manor",
        zone: "Ogham Manor",
        description: "Kill Candlemass, the Living Rite, then use Candlemass' Essence.",
        why: "+20 maximum Life, permanent.",
        rewards: [{ kind: "life", amount: 20 }],
      }),
    ],
    tips: [
      "Pick one main skill from your starting weapon and keep its gem upgraded. Put support gems in that skill's sockets.",
      "Spend passive points as you get them, and set up a loot filter in the game's options.",
    ],
    mistake: "Skipping resistances and flasks because early monsters feel easy. Later acts punish this.",
    source: guides("Permanent rewards checked against three 1.0 guide sites."),
  },
  {
    act: 2,
    title: "Act 2",
    checkpoints: [],
    steps: [
      reward({
        id: "campaign-a2-kabala",
        title: "Kill Kabala, Constrictor Queen in Keth",
        zone: "Keth",
        description: "Kabala waits in Keth. Pick up the Kabala Clan Relic here too; you need it in the Valley of the Titans.",
        why: "+2 weapon set passive points.",
        rewards: [points()],
      }),
      reward({
        id: "campaign-a2-charm-altar",
        title: "Place both clan relics on the altar in the Valley of the Titans",
        zone: "The Valley of the Titans",
        description: "Put the Kabala and Sun Clan Relics on the Relic Altar, then pick one of the two charm bonuses.",
        why: "+1 Charm Slot, plus your choice of charm bonus.",
        rewards: [{ kind: "charm-slot", amount: 1 }],
        choice: {
          options: ["30% increased Charm Charges gained", "30% increased Charm Effect Duration"],
          changeable: "yes",
          changeWhere: "the Relic Altar",
        },
      }),
      reward({
        id: "campaign-a2-final-letter",
        title: "Give Shambrin the Final Letter from Deshar",
        zone: "Deshar",
        description: "Loot the Final Letter from the fallen body in Deshar and deliver it to Shambrin.",
        why: "+2 weapon set passive points.",
        rewards: [points()],
      }),
      reward({
        id: "campaign-a2-garukhan-shrine",
        title: "Pray at the Sisters of Garukhan shrine",
        zone: "The Spires of Deshar",
        description: "Use the Sisters of Garukhan shrine in the Spires of Deshar.",
        why: "+10% Lightning Resistance, permanent.",
        rewards: [{ kind: "resistance", element: "lightning", amount: 10 }],
      }),
    ],
    tips: [
      "Check the vendor and your drops for a better weapon and body armour each act; gear is the fastest power gain.",
      "Watch your fire, cold and lightning resistance on the character sheet and swap in gear that has it.",
    ],
    mistake: "Wearing the same gear from Act 1. Check your weapon and armour every act.",
    source: guides("Permanent rewards checked against three 1.0 guide sites."),
  },
  {
    act: 3,
    title: "Act 3",
    checkpoints: [],
    steps: [
      reward({
        id: "campaign-a3-silverfist",
        title: "Kill Mighty Silverfist in the Jungle Ruins",
        zone: "Jungle Ruins",
        description: "Mighty Silverfist roams the Jungle Ruins.",
        why: "+2 weapon set passive points.",
        rewards: [points()],
      }),
      withSources(["GGG 1.0 campaign bonus announcement", "Mobalytics permanent buffs"], {
        id: "campaign-a3-venom-crypts",
        title: "Bring the venom from the Venom Crypts to Servi",
        zone: "The Venom Crypts",
        description: "Take the Corpse-snake Venom from the Venom Crypts to Servi and pick one bonus.",
        why: "Choose one lasting defensive bonus.",
        tips: ["GGG's 1.0 announcement says campaign bonuses with several choices can be respecced from the Passive Skill screen. ConquestCapped and Outputlag (Dec 2026) say the same for this one."],
        choice: {
          options: ["25% increased Stun Threshold", "30% increased Elemental Ailment Threshold", "25% increased Mana Regeneration Rate"],
          changeable: "yes",
          changeWhere: "Passive Skill screen",
        },
      }),
      reward({
        id: "campaign-a3-ignagduk",
        title: "Kill Ignagduk, the Bog Witch in the Azak Bog",
        zone: "The Azak Bog",
        description: "Kill Ignagduk, then use the Gemrot Skull.",
        why: "+30 Spirit, permanent.",
        rewards: [{ kind: "spirit", amount: 30 }],
      }),
      reward({
        id: "campaign-a3-blackjaw",
        title: "Kill Blackjaw in Jiquani's Machinarium",
        zone: "Jiquani's Machinarium",
        description: "Kill Blackjaw, the Remnant, then use the Flame Core.",
        why: "+10% Fire Resistance, permanent.",
        rewards: [{ kind: "resistance", element: "fire", amount: 10 }],
      }),
      // Id kept from 0.x so existing ticks still count. 1.0 renamed this bench from the Reforging Bench to the
      // Forgemaster's Bench; "Reforging Bench" now means Varric's Conquerors league bench from Act 1.
      {
        id: "campaign-act3-reforge-bench",
        title: "Unlock the Forgemaster's Bench",
        zone: "The Molten Vault",
        tier: "required",
        description: "Kill Mektul, the Forgemaster in the Molten Vault and bring the Hammer of Kamasa to Oswald to unlock the Forgemaster's Bench.",
        why: "It turns three Waystones of one tier into one of the next tier, and you will use it again in the endgame.",
        tips: ["1.0 renamed it from the Reforging Bench. In the Conquerors league, the Reforging Bench is Varric's league bench."],
        rewards: [{ kind: "bench", bench: "forgemaster" }],
        verified: "confirmed",
        sources: ["ConquestCapped", "Conquerors guide"],
      },
      reward({
        id: "campaign-a3-sacrificial-heart",
        title: "Offer a Sacrificial Heart in Aggorat",
        zone: "Aggorat",
        description: "Place a Sacrificial Heart on the Blood Sacrifice altar in Aggorat.",
        why: "+2 weapon set passive points.",
        rewards: [points()],
      }),
    ],
    tips: [
      "Do the Ascendancy trial when it opens and spend Ascendancy points as you earn them; come back later if it is too hard.",
      "Recheck resistances and fix the weakest element first, and swap in higher-level skill gems.",
    ],
    mistake: "Leaving Ascendancy points unspent because the trial looked hard. Go back when you are stronger.",
    source: guides("Permanent rewards checked against three 1.0 guide sites."),
  },
  {
    act: 4,
    title: "Act 4",
    checkpoints: [],
    steps: [
      reward({
        id: "campaign-a4-omniphobia",
        title: "Kill Omniphobia, Fear Manifest at Journey's End",
        zone: "Journey's End",
        description: "Kill Omniphobia at Journey's End, then talk to Tujen.",
        why: "+2 weapon set passive points.",
        rewards: [points()],
      }),
      reward({
        id: "campaign-a4-navali-gift",
        title: "Find Navali's gift in the Silent Hall",
        zone: "Eye of Hinekora",
        description: "Find the Silent Hall in the Eye of Hinekora and take the gift.",
        why: "+5% increased maximum Mana, permanent.",
        rewards: [{ kind: "mana-percent", amount: 5 }],
      }),
      withSources(["In-game check (Dec 16, 2026)"], {
        id: "campaign-a4-tattoos",
        title: "Pass the three Tests of Strength in the Halls of the Dead",
        zone: "Halls of the Dead",
        description: "Each test gives a tattoo with a choice of an attribute or an elemental resistance.",
        why: "Three permanent tattoo bonuses of your choice.",
        tips: [
          "Take the resistance on each tattoo. You can't change the pick later, and resistances drop 10% with every new act.",
          "ConquestCapped says the tattoos change on the Passive Skill screen, but an in-game check on Dec 16, 2026 showed they can't.",
        ],
        coreTips: [0],
        choice: {
          options: ["+5 Dexterity or +5% Lightning Resistance", "+5 Intelligence or +5% Cold Resistance", "+5 Strength or +5% Fire Resistance"],
          changeable: "no",
        },
      }),
      reward({
        id: "campaign-a4-yama",
        title: "Kill Yama the White and meet Hinekora",
        zone: "Halls of the Dead",
        description: "Kill Yama the White, hand the Silver Coin to Navali and meet Hinekora.",
        why: "+2 weapon set passive points.",
        rewards: [points()],
      }),
      withSources(["GGG 1.0 campaign bonus announcement"], {
        id: "campaign-a4-kaimana",
        title: "Bring the Great White One's fin to Kaimana",
        zone: "Whakapanu Island",
        description: "Kill the Great White One on Whakapanu Island and bring the Shark Fin to Kaimana.",
        why: "Choose one lasting defensive lesson.",
        tips: ["GGG's 1.0 announcement says campaign bonuses with several choices can be respecced from the Passive Skill screen. ConquestCapped and Outputlag (Dec 2026) name this lesson as one of them."],
        choice: {
          options: ["Kaom's Lesson", "Rakiata's Lesson"],
          changeable: "yes",
          changeWhere: "Passive Skill screen",
        },
      }),
      reward({
        id: "campaign-a4-goddess-of-justice",
        title: "Pray to the Goddess of Justice in the Abandoned Prison",
        zone: "Abandoned Prison",
        description: "Use the Goddess of Justice statue in the prison Chapel and pick one flask bonus.",
        why: "A permanent flask bonus of your choice.",
        choice: {
          options: ["30% increased Life Recovery from Flasks", "30% increased Mana Recovery from Flasks"],
          changeable: "yes",
        },
      }),
    ],
    tips: [
      "1.0 removed the Interludes. Early-access characters that were in one now return to Kingsmarch, Act 4.",
      "Check life, resistances and your weapon before the act's boss, and buy flasks if you are low.",
    ],
    mistake: "Rushing the boss with the same gear and resistances from Act 3. Check them first.",
    source: guides("Permanent rewards checked against three 1.0 guide sites."),
  },
  {
    act: 5,
    title: "Act 5",
    newIn: "1.0",
    checkpoints: [],
    steps: [
      route({
        id: "campaign-a5-oriath-harbour",
        title: "Oriath Harbour: free Cedrus and kill Odyg",
        zone: "Oriath Harbour",
        areaLevel: 54,
        waypoint: true,
        tier: "required",
        description: "Reach the city walls, free Cedrus and kill Odyg, the Watch Sergeant.",
        why: "Opens the Act 5 town.",
      }),
      route({
        id: "campaign-a5-hideaway",
        title: "The Hideaway: talk to Cedrus, the Hooded One and Elwynian",
        zone: "The Hideaway",
        town: true,
        waypoint: true,
        tier: "required",
        description: "The Act 5 town. Elwynian starts the quest whose vial you drink after the Cisterns.",
        why: "Every Act 5 reward is turned in or started here.",
      }),
      route({
        id: "campaign-a5-slums",
        title: "Slums of Theopolis: find the Cisterns",
        zone: "Slums of Theopolis",
        areaLevel: 54,
        waypoint: false,
        tier: "required",
        description: "Cross the slums to the entrance of the Cisterns.",
        why: "The only Act 5 zone without a waypoint, so don't leave it half done.",
      }),
      routeReward({
        id: "campaign-a5-cisterns",
        title: "The Cisterns: kill the Vermin Lord and claim the vial",
        zone: "The Cisterns",
        areaLevel: 55,
        waypoint: true,
        tier: "required",
        description:
          "Kill The Vermin Lord. Destroy the Roach Nests on the Waterwheel, then drink Elwynian's Mysterious Vial in the Hideaway.",
        why: "+5% increased maximum Life, permanent.",
        rewards: [{ kind: "life-percent", amount: 5 }],
        links: [ACT5_BONUS_LINK],
      }),
      route({
        id: "campaign-a5-plaza-of-patrons",
        title: "Plaza of Patrons: summon Cedrus",
        zone: "Plaza of Patrons",
        areaLevel: 55,
        waypoint: true,
        tier: "required",
        description: "Summon Cedrus to start Dear Veronica, which opens the Grand Arena.",
        why: "The hub for the Grand Arena detour and the Eternal Pantheon.",
      }),
      routeReward({
        id: "campaign-a5-grand-arena",
        title: "The Grand Arena: kill Thrax and return Veronica",
        zone: "The Grand Arena",
        areaLevel: 56,
        waypoint: true,
        tier: "detour",
        description: "A dead-end side area off the Plaza of Patrons. Kill Thrax, then bring Veronica back to the Hideaway.",
        why: "+2 weapon set passive points.",
        rewards: [points()],
        links: [ACT5_BONUS_LINK],
      }),
      route({
        id: "campaign-a5-eternal-pantheon",
        title: "Eternal Pantheon: reach the Temple of Innocence",
        zone: "Eternal Pantheon",
        areaLevel: 56,
        waypoint: true,
        tier: "required",
        description: "Solve the Ring of Statues and summon Cedrus and the Hooded One at the Temple of Innocence.",
        why: "Main story gate to the Hallowed Tombs.",
      }),
      route({
        id: "campaign-a5-hallowed-tombs",
        title: "The Hallowed Tombs: pass through",
        zone: "The Hallowed Tombs",
        areaLevel: 56,
        waypoint: true,
        tier: "required",
        description: "Nothing required here. The side path to the Blighted Crypt starts in this zone.",
        why: "Don't miss the Blighted Crypt entrance on the way through.",
      }),
      routeReward({
        id: "campaign-a5-blighted-crypt",
        title: "Blighted Crypt: destroy the Heart of the Blight",
        zone: "Blighted Crypt",
        areaLevel: 58,
        waypoint: true,
        tier: "detour",
        description: "A dead-end side area off the Hallowed Tombs. Summon Elwynian, destroy the Heart of the Blight and consume the Gemcrust Skull.",
        why: "+40 Spirit, the largest Spirit reward in the campaign.",
        rewards: [{ kind: "spirit", amount: 40 }],
        links: [ACT5_BONUS_LINK],
      }),
      route({
        id: "campaign-a5-gardens-of-cecilia",
        title: "Gardens of Cecilia: cross to the Fallen Estates",
        zone: "Gardens of Cecilia",
        areaLevel: 57,
        waypoint: true,
        tier: "required",
        description: "A connector with no boss.",
        why: "Main route to the Fallen Estates.",
      }),
      route({
        id: "campaign-a5-fallen-estates",
        title: "Fallen Estates: open the gate",
        zone: "Fallen Estates",
        areaLevel: 57,
        waypoint: true,
        tier: "required",
        description: "Summon Cedrus and Elwynian at the gate. The side entrance to the Den of Pleasure is here.",
        why: "Main story gate to the Estate of the High Templar.",
      }),
      routeReward({
        id: "campaign-a5-den-of-pleasure",
        title: "Den of Pleasure: kill Armando, the Showman",
        zone: "Den of Pleasure",
        areaLevel: 59,
        waypoint: true,
        tier: "detour",
        description: "A side area off the Fallen Estates. Kill Armando, then read the Book of Specialisation.",
        why: "+2 weapon set passive points.",
        rewards: [points()],
        links: [ACT5_BONUS_LINK],
      }),
      route({
        id: "campaign-a5-estate-of-the-high-templar",
        title: "Estate of the High Templar: kill Siro",
        zone: "Estate of the High Templar",
        areaLevel: 58,
        waypoint: true,
        tier: "required",
        description: "Place the four Busts in the Dining Hall, then kill Siro, the Tortured Beast.",
        why: "Main story gate to the Undercroft.",
      }),
      route({
        id: "campaign-a5-undercroft",
        title: "The Undercroft: find the way to the Cradle of the Nine",
        zone: "The Undercroft",
        areaLevel: 58,
        waypoint: true,
        tier: "required",
        description: "Find the exit to the Cradle of the Nine.",
        why: "Main route.",
      }),
      route({
        id: "campaign-a5-cradle-of-the-nine",
        title: "Cradle of the Nine: kill Paulius",
        zone: "Cradle of the Nine",
        areaLevel: 59,
        waypoint: true,
        tier: "required",
        description: "Watch the Choosing Ceremony, speak to Essie and kill Paulius, Protector of the Nine.",
        why: "Main story gate.",
      }),
      route({
        id: "campaign-a5-procession-hall",
        title: "The Procession Hall: kill Nero",
        zone: "The Procession Hall",
        areaLevel: 59,
        waypoint: true,
        tier: "required",
        description: "Kill Nero, Pontifex of Utopia.",
        why: "Main route to the Noble Terraces.",
      }),
      route({
        id: "campaign-a5-noble-terraces",
        title: "Noble Terraces: kill Magnus and open the Sea Gate",
        zone: "Noble Terraces",
        areaLevel: 60,
        waypoint: true,
        tier: "required",
        description: "Kill Magnus, Gavel of the Saviour, then pull the lever to open the Sea Gate.",
        why: "The last gate before the act's final boss.",
      }),
      route({
        id: "campaign-a5-square-of-the-saviour",
        title: "Square of the Saviour: kill Lumerius",
        zone: "Square of the Saviour",
        areaLevel: 60,
        waypoint: true,
        tier: "required",
        description: "Kill Lumerius, the Saviour to finish Act 5.",
        why: "Ends Act 5.",
      }),
    ],
    rewardGuide: { label: "Act 5 reward walkthrough", href: ACT5_BONUS_LINK.href },
    tips: ["The Grand Arena and the Blighted Crypt are dead ends: claim the reward, then go back the way you came."],
    source: guides("Route checked against poe2db and ConquestCapped; rewards against three 1.0 guide sites."),
  },
  {
    act: 6,
    title: "Act 6",
    newIn: "1.0",
    checkpoints: [],
    steps: [
      act6Route({
        id: "campaign-a6-corrupted-expanse",
        title: "Corrupted Expanse: open the three dreams",
        zone: "Corrupted Expanse",
        areaLevel: 61,
        description: "The Act 6 hub. Asala's, Doryani's and Tavakai's dreams open from here.",
        why: "Every dream starts here.",
      }),
      act6Route({
        id: "campaign-a6-asala-dream",
        title: "Asala's Dream: kill Asala, the Divine Sekhema",
        zone: "Asala's Dream",
        areaLevel: 61,
        description: "One of the three dreams. Do them in any order.",
        why: "One of the three dreams that open Oriana's Dream.",
      }),
      act6Route({
        id: "campaign-a6-doryani-dream",
        title: "Doryani's Dream: kill Doryani, the Prodigium",
        zone: "Doryani's Dream",
        areaLevel: 61,
        description: "One of the three dreams. Do them in any order.",
        why: "One of the three dreams that open Oriana's Dream.",
      }),
      act6Route({
        id: "campaign-a6-tavakai-dream",
        title: "Tavakai's Dream: kill Tavakai, the Ngakuramakoi",
        zone: "Tavakai's Dream",
        areaLevel: 61,
        description: "One of the three dreams. Do them in any order.",
        why: "One of the three dreams that open Oriana's Dream.",
      }),
      withSources(["poe2db"], {
        id: "campaign-a6-oriana",
        title: "Kill Oriana, the Fractured",
        zone: "Oriana's Dream",
        areaLevel: 63,
        description: "Oriana's Dream opens once all three dreams are done. She is on the main story path, so you can't miss her.",
        why: "+2 weapon set passive points.",
        tips: ["The reward is confirmed by three guides; poe2db and ConquestCapped agree on the area level."],
        rewards: [points()],
        links: [ACT6_BONUS_LINK],
      }),
      act6Route({
        id: "campaign-a6-domain-of-the-beast",
        title: "Domain of the Beast: reach the Nexus of Nightmare",
        zone: "Domain of the Beast",
        areaLevel: 64,
        description: "A connector to the act's final boss.",
        why: "Main route to The Beast.",
      }),
      act6Route({
        id: "campaign-a6-nexus-of-nightmare",
        title: "Nexus of Nightmare: kill The Beast",
        zone: "Nexus of Nightmare",
        areaLevel: 64,
        description: "Kill The Beast, the campaign's final boss.",
        why: "Ends the campaign and opens The Ziggurat Refuge.",
      }),
      {
        id: "campaign-a6-doryani",
        title: "Speak to Doryani in The Ziggurat Refuge",
        zone: "The Ziggurat Refuge",
        description: "After you kill The Beast, travel to The Ziggurat Refuge and speak to Doryani. Check your inventory for the Book of Specialisation.",
        why: "+2 weapon set passive points, the last 2 of the 24.",
        verified: "confirmed",
        sources: ["ConquestCapped (Dec 11–12)", "Outputlag (Dec 12)", "GameRiv (Dec 14)"],
        tips: [
          `From area level ${RESISTANCE_PENALTY.endgameAreaLevel}, the endgame maps, your elemental resistances take -${RESISTANCE_PENALTY.endgame}%.`,
          "Three 1.0 guides agree on the +2 points. Outputlag says the book drops when The Beast dies; ConquestCapped and GameRiv place it with Doryani after the kill. Either way it comes at the end of Act 6.",
        ],
        coreTips: [0],
        rewards: [points()],
        links: [ACT6_BONUS_LINK],
      },
    ],
    tips: [
      "The three dreams open from the Corrupted Expanse and can be done in any order. Oriana's Dream opens after all three.",
      "Cap your fire, cold and lightning resistances before Oriana and The Beast.",
    ],
    rewardGuide: { label: "Act 6 reward walkthrough", href: "https://conquestcapped.com/guides/path-of-exile-2/act-6/" },
    source: guides("Rewards checked against three 1.0 guide sites. Zones, area levels and bosses checked against poe2db (Dec 22, 2026) and ConquestCapped (Dec 12, 2026)."),
  },
];

export interface RewardTotals {
  passivePoints: number;
  spirit: number;
  resistance: Record<Element, number>;
  life: number;
  lifePercent: number;
  manaPercent: number;
  charmSlots: number;
  benches: number;
  /** Steps that carry a choice reward. */
  choices: number;
}

/** Adds up the permanent rewards of the given steps. Pass the ticked steps for a tracker, or every step for the run total. */
export function sumRewards(steps: readonly CampaignStep[]): RewardTotals {
  const t: RewardTotals = {
    passivePoints: 0,
    spirit: 0,
    resistance: { cold: 0, lightning: 0, fire: 0 },
    life: 0,
    lifePercent: 0,
    manaPercent: 0,
    charmSlots: 0,
    benches: 0,
    choices: 0,
  };
  for (const s of steps) {
    if (s.choice) t.choices += 1;
    for (const r of s.rewards ?? []) {
      switch (r.kind) {
        case "passive-points":
          t.passivePoints += r.amount;
          break;
        case "spirit":
          t.spirit += r.amount;
          break;
        case "resistance":
          t.resistance[r.element] += r.amount;
          break;
        case "life":
          t.life += r.amount;
          break;
        case "life-percent":
          t.lifePercent += r.amount;
          break;
        case "mana-percent":
          t.manaPercent += r.amount;
          break;
        case "charm-slot":
          t.charmSlots += r.amount;
          break;
        case "bench":
          t.benches += 1;
          break;
      }
    }
  }
  return t;
}

/** A step that grants a permanent stat or choice (not a bench unlock or a plain route step). */
export const isPermanentReward = (s: CampaignStep): boolean =>
  Boolean(s.choice) || (s.rewards ?? []).some((r) => r.kind !== "bench");

const ELEMENT_LABEL: Record<Element, string> = { cold: "Cold", lightning: "Lightning", fire: "Fire" };

/** The resistance card's penalty line: none in Act 1, then the act's drop and the running total. */
export function penaltyLine(act: number, penalty: number): string {
  if (penalty === 0) return `No resistance penalty in Act ${act}. From Act 2 each new act lowers fire, cold and lightning resistance by 10%; chaos has none.`;
  return `Fire, cold and lightning resistance drop 10% when you enter Act ${act} (-${penalty}% in all).`;
}

/** Checkpoint cards derived from the act's rewards and penalty, so the cards and the steps can never disagree. */
function checkpointsFor(act: number, steps: CampaignStep[], penalty: number): Checkpoint[] {
  const res = steps.flatMap((s) =>
    (s.rewards ?? []).flatMap((r) => (r.kind === "resistance" ? [`+${r.amount}% ${ELEMENT_LABEL[r.element]} Resistance`] : [])),
  );
  const resText = `${penaltyLine(act, penalty)} ${res.length ? `Reward: ${res.join(", ")}.` : "No resistance reward this act."}`;
  const t = sumRewards(steps);
  const gains = [
    t.spirit ? `+${t.spirit} Spirit` : "",
    t.passivePoints ? `${t.passivePoints} weapon set points` : "",
    t.life ? `+${t.life} maximum Life` : "",
    t.lifePercent ? `+${t.lifePercent}% maximum Life` : "",
    t.manaPercent ? `+${t.manaPercent}% maximum Mana` : "",
    t.charmSlots ? `+${t.charmSlots} Charm Slot` : "",
  ].filter(Boolean);
  return [
    { kind: "level", label: "Level target" },
    { kind: "resistance", label: "Resistances", text: resText },
    { kind: "spirit", label: "Spirit and permanent rewards", text: gains.length ? gains.join(", ") : undefined },
  ];
}

export const campaignActs: CampaignAct[] = actsInput.map((a) => {
  const resistancePenalty = RESISTANCE_PENALTY.byAct[a.act];
  return { ...a, resistancePenalty, checkpoints: checkpointsFor(a.act, a.steps, resistancePenalty) };
});

export const CAMPAIGN_STEP_IDS: string[] = campaignActs.flatMap((a) => a.steps.map((s) => s.id));

/** Every reward row: 24 weapon set points, 100 Spirit, 10% of each resistance and so on. */
export const CAMPAIGN_REWARD_TOTALS: RewardTotals = sumRewards(campaignActs.flatMap((a) => a.steps));

/**
 * The run total the tracker counts toward (B3): only confirmed rows, each a unique objective, and only the fixed
 * rewards. Choice bonuses (tattoo resistances, the Venom, Shark Fin, flask and charm picks) depend on the player's pick
 * and are never added, so a resistance total here is the base you get whatever you choose.
 */
export const VERIFIED_REWARD_STEPS: readonly CampaignStep[] = campaignActs.flatMap((a) => a.steps).filter((s) => s.verified === "confirmed");
export const VERIFIED_REWARD_TOTALS: RewardTotals = sumRewards(VERIFIED_REWARD_STEPS);

/** Reward rows a guide reports but nobody has confirmed (none today; Doryani was confirmed Dec 20). Shown apart from the totals. */
export const REPORTED_REWARD_STEPS: readonly CampaignStep[] = campaignActs
  .flatMap((a) => a.steps)
  .filter((s) => s.verified !== "confirmed" && (s.rewards ?? []).some((r) => r.kind !== "bench"));
export const REPORTED_REWARD_TOTALS: RewardTotals = sumRewards(REPORTED_REWARD_STEPS);

const isBenchOnly = (s: CampaignStep): boolean => !isPermanentReward(s) && (s.rewards ?? []).some((r) => r.kind === "bench");

/**
 * How the reward steps split (B3): permanent stats or choices, and the bench unlocks that aren't stats. Together they
 * are every step the reward tracker counts, so copy built from this always agrees with its "x of N claimed".
 */
export const REWARD_STEP_COUNTS: { permanent: number; bench: number } = {
  permanent: campaignActs.flatMap((a) => a.steps).filter(isPermanentReward).length,
  bench: campaignActs.flatMap((a) => a.steps).filter(isBenchOnly).length,
};

/** "26 permanent rewards + 2 bench unlocks", from the data. */
export const REWARD_COUNT_LABEL = `${REWARD_STEP_COUNTS.permanent} permanent rewards + ${REWARD_STEP_COUNTS.bench} bench unlocks`;

/**
 * The 0.x generic advice step ids, retired in the 1.0 rebuild. Never reuse them: a stored tick on one is ignored.
 * (`campaign-act3-reforge-bench` was kept and is not listed.)
 */
export const RETIRED_STEP_IDS: readonly string[] = [
  "campaign-act1-weapon-skill",
  "campaign-act1-quest-rewards",
  "campaign-act1-passives",
  "campaign-act1-loot-filter",
  "campaign-act1-boss",
  "campaign-act2-upgrade-gear",
  "campaign-act2-resistances",
  "campaign-act2-support-gems",
  "campaign-act2-spirit",
  "campaign-act2-boss",
  "campaign-act3-ascendancy",
  "campaign-act3-resistances",
  "campaign-act3-gems",
  "campaign-act3-boss",
  "campaign-act4-kingsmarch",
  "campaign-act4-gear-check",
  "campaign-act4-permanent-rewards",
  "campaign-act4-boss",
];
