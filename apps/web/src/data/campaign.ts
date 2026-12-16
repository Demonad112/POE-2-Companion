import type { SourceRef } from "@/lib/types";

/**
 * Campaign checklist content (F5). Hand-written from 0.x leveling knowledge, so every Acts 1-4 row is `unverified`
 * with `asOfPatch: "0.5"`. Acts 5-6 are new in 1.0 and stay empty until a live playthrough.
 *
 * Rules: never guess a 1.0 number (leave `levelTarget` and checkpoint `text` undefined; the page shows "filled after
 * a live run"). Step ids are the localStorage key for progress: keep them stable, only append.
 */

export type CheckpointKind = "level" | "resistance" | "spirit";

export interface Checkpoint {
  kind: CheckpointKind;
  label: string;
  /** Undefined until verified on a live run; rendered as a placeholder. */
  text?: string;
}

export interface CampaignStep {
  /** Always prefixed `campaign-`. */
  id: string;
  title: string;
  description: string;
  why: string;
  tips?: string[];
  verified: SourceRef["verified"];
}

export interface CampaignAct {
  act: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  newIn?: "1.0";
  /** [min, max] character level. Undefined = not verified yet. */
  levelTarget?: [number, number];
  checkpoints: Checkpoint[];
  steps: CampaignStep[];
  /** The one common mistake this act. Undefined for acts not yet written. */
  mistake?: string;
  source: SourceRef;
}

const draft = (): SourceRef => ({
  sourceDoc: "leveling-notes-0.x",
  asOfPatch: "0.5",
  verified: "unverified",
  note: "Written from 0.x leveling notes. Not re-checked on a live 1.0 run.",
});

const pending = (): SourceRef => ({
  sourceDoc: "leveling-notes-0.x",
  asOfPatch: "1.0",
  verified: "unverified",
  note: "New in 1.0. Filled after a live playthrough.",
});

const checkpoints = (): Checkpoint[] => [
  { kind: "level", label: "Level target" },
  { kind: "resistance", label: "Resistance check" },
  { kind: "spirit", label: "Spirit and permanent rewards" },
];

export const campaignActs: CampaignAct[] = [
  {
    act: 1,
    title: "Act 1",
    checkpoints: checkpoints(),
    steps: [
      {
        id: "campaign-act1-weapon-skill",
        title: "Pick your first skill and keep its gem upgraded",
        description:
          "Your first skill comes from your starting weapon. Use it as your main attack while you learn the game, and swap in better gems as quests and drops hand them out.",
        why: "A single clear main skill makes the early game easy. Spreading gems across many skills just slows you down.",
        tips: [
          "Skill and support gems drop uncut. Cut them at the vendor or in your inventory into what you need.",
          "Put support gems in the same skill's sockets. A support does nothing on its own.",
        ],
        verified: "unverified",
      },
      {
        id: "campaign-act1-quest-rewards",
        title: "Always take quest rewards",
        description:
          "Finish each area's quest and take the reward before moving on. Some rewards are permanent, such as passive points and bonuses that stay with the character.",
        why: "Missed permanent rewards are the main way a campaign character ends up weaker than it should be.",
        tips: ["If you are unsure whether a reward is permanent, take it anyway; a reward you skip may not be offered again."],
        verified: "unverified",
      },
      {
        id: "campaign-act1-passives",
        title: "Spend your passive points as you get them",
        description:
          "Open the passive tree after each level up or quest. Take nearby life and damage nodes toward your skill, and leave long detours for later.",
        why: "Unspent points are lost power. A short path to your first notable is worth more than a perfect plan.",
        verified: "unverified",
      },
      {
        id: "campaign-act1-loot-filter",
        title: "Set up a loot filter",
        description:
          "Import a loot filter in the game's options so junk is hidden and good drops stand out.",
        why: "It saves the most time of any one setting and makes it easy to see what is worth picking up.",
        verified: "unverified",
      },
      {
        id: "campaign-act1-boss",
        title: "Beat the Act 1 boss and move on",
        description:
          "Kill the act's final boss and take its reward. If you are dying, use your flasks sooner and fight from range.",
        why: "Boss fights are where flasks and positioning matter first. Learning them here is cheap.",
        verified: "unverified",
      },
    ],
    mistake: "Skipping resistances and flasks because early monsters feel easy. Later acts punish this.",
    source: draft(),
  },
  {
    act: 2,
    title: "Act 2",
    checkpoints: checkpoints(),
    steps: [
      {
        id: "campaign-act2-upgrade-gear",
        title: "Replace your weapon and armour",
        description:
          "Check the vendor and your drops for a better weapon and body armour. Look at the item's damage or armour numbers compared with what you wear.",
        why: "Gear is the fastest power increase in the campaign, faster than most passive points.",
        verified: "unverified",
      },
      {
        id: "campaign-act2-resistances",
        title: "Check your resistances",
        description:
          "Open your character sheet and look at fire, cold and lightning resistance. Pick up gear with resistances on it and swap when it is better.",
        why: "Elemental hits get stronger as you go. Resistances are the cheapest way to take less damage.",
        tips: ["The campaign applies resistance penalties as you advance, so a total that looked fine in Act 1 may not be now."],
        verified: "unverified",
      },
      {
        id: "campaign-act2-support-gems",
        title: "Add support gems to your main skill",
        description:
          "Socket the support gems you have picked up into your main skill. Choose ones that match what the skill does, such as added damage for a damage skill.",
        why: "Supports are a big part of your damage, and they cost no passive points.",
        verified: "unverified",
      },
      {
        id: "campaign-act2-spirit",
        title: "Check your Spirit",
        description:
          "If you use a permanent skill like an aura or minion, open the skill panel and make sure you have enough Spirit. Take any Spirit reward from a quest.",
        why: "A permanent skill with no Spirit left over will not stay active.",
        verified: "unverified",
      },
      {
        id: "campaign-act2-boss",
        title: "Beat the Act 2 boss",
        description:
          "Clear the act's final boss. Use dodge roll and flasks, and retreat when your life is low.",
        why: "Act 2 bosses hit harder than Act 1. Practice here carries over to every later act.",
        verified: "unverified",
      },
    ],
    mistake: "Wearing the same gear from Act 1. Check your weapon and armour every act.",
    source: draft(),
  },
  {
    act: 3,
    title: "Act 3",
    checkpoints: checkpoints(),
    steps: [
      {
        id: "campaign-act3-ascendancy",
        title: "Unlock your Ascendancy",
        description:
          "Complete the Ascendancy trials when they are offered, then pick your Ascendancy. Spend its points as you earn them.",
        why: "Ascendancy passives are a large, permanent power boost, so do not leave them unspent.",
        tips: ["If a trial is too hard, level up and come back; the trial is optional until you want the points."],
        verified: "unverified",
      },
      {
        id: "campaign-act3-reforge-bench",
        title: "Find the reforging bench",
        description:
          "Finish the Act 3 quest that unlocks the reforging bench. It turns three of an item into a better one, and you will use it again in the endgame.",
        why: "It is a permanent unlock that matters for Waystones later.",
        verified: "unverified",
      },
      {
        id: "campaign-act3-resistances",
        title: "Recheck resistances",
        description:
          "Look at your elemental resistances again. Replace pieces that have none, and fix the weakest element first.",
        why: "Bosses in later acts deal large elemental hits. A low resistance shows up here first.",
        verified: "unverified",
      },
      {
        id: "campaign-act3-gems",
        title: "Update skill and support gems",
        description:
          "Look for higher-level skill gems and new supports. Replace outdated ones and keep your main skill's sockets full.",
        why: "Gem upgrades are cheap and often skipped.",
        verified: "unverified",
      },
      {
        id: "campaign-act3-boss",
        title: "Beat the Act 3 boss",
        description:
          "Defeat the final boss of the act and take any reward before you leave.",
        why: "Your gear and resistances should be in shape by now, before the later acts get harder.",
        verified: "unverified",
      },
    ],
    mistake: "Leaving Ascendancy points unspent because the trial looked hard. Go back when you are stronger.",
    source: draft(),
  },
  {
    act: 4,
    title: "Act 4",
    checkpoints: checkpoints(),
    steps: [
      {
        id: "campaign-act4-kingsmarch",
        title: "Reach Kingsmarch and set up",
        description:
          "Kingsmarch is the Act 4 hub. Find the vendors and stash, and sell or stash what you do not need.",
        why: "A hub you know saves time every time you return to town.",
        tips: ["1.0 removed the Interludes. Early-access characters that were in one now return to Kingsmarch, Act 4."],
        verified: "unverified",
      },
      {
        id: "campaign-act4-gear-check",
        title: "Gear and resistance check before the boss",
        description:
          "Check life, resistances and your weapon. Swap anything weak and buy flasks if you are low.",
        why: "Act 4 is where an under-geared character gets stuck.",
        verified: "unverified",
      },
      {
        id: "campaign-act4-permanent-rewards",
        title: "Collect every permanent reward",
        description:
          "Before you leave, re-open your quest log and check nothing is left to claim, especially passive points, Spirit and Ascendancy points.",
        why: "Permanent rewards carry into the endgame, so missing one is a permanent loss of power.",
        verified: "unverified",
      },
      {
        id: "campaign-act4-boss",
        title: "Beat the Act 4 boss",
        description:
          "Defeat the act's boss. In 1.0 the campaign continues into Acts 5 and 6.",
        why: "This is the last act covered by 0.x notes. Acts 5 and 6 are filled after a live run.",
        verified: "unverified",
      },
    ],
    mistake: "Rushing the boss with the same gear and resistances from Act 3. Check them first.",
    source: draft(),
  },
  {
    act: 5,
    title: "Act 5",
    newIn: "1.0",
    checkpoints: checkpoints(),
    steps: [],
    source: pending(),
  },
  {
    act: 6,
    title: "Act 6",
    newIn: "1.0",
    checkpoints: checkpoints(),
    steps: [],
    source: pending(),
  },
];

export const CAMPAIGN_STEP_IDS: string[] = campaignActs.flatMap((a) => a.steps.map((s) => s.id));
