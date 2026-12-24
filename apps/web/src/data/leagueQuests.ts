import type { CampaignAct, CampaignStep } from "@/data/campaign";
import { LEAGUES } from "@/lib/constants";
import type { GlossaryTerm } from "@/lib/types";

/**
 * League-only campaign content for the Conquerors of Wraeclast challenge league (1.0, launched 2026-12-11).
 *
 * Everything league-specific lives in this one file, so it can be switched off or deleted in one place when the
 * league ends:
 * - Set `LEAGUE_QUESTS.enabled` to `false` to hide every row and glossary entry at once.
 * - The rows also hide on their own once `LEAGUES[0]` (the trade league, `NEXT_PUBLIC_LEAGUES` or the default in
 *   `lib/constants.ts`) is no longer `LEAGUE_QUESTS.league`, so a patch-day league switch can't leave them stale.
 * - To remove them for good: delete this file, the league block in `CampaignChecklist.tsx`, the spread at the end of
 *   `data/glossary.ts` and `test/leagueQuests.test.ts`.
 *
 * The rows are optional extras. They never join `campaignActs`, so the act progress counts, the reward tracker and
 * the 24-point / 100-Spirit totals ignore them. Ticks share the campaign progress slice (ids start `campaign-league-`)
 * and are simply not shown once the league rows are off.
 *
 * Verification bar, as in `campaign.ts`: `confirmed` needs two dated 1.0 sources that agree, named in `sources`.
 * The Blood Basin quests stay `unverified`: no source names their zone, only guesses one.
 * The Conquerors guide's "secret" Act 5 rewards (+5% Chaos resistance, +1 passive point) are left out on purpose: two
 * 1.0 Act 5 guides list only the four Act 5 rewards already in `campaign.ts`.
 */

export const LEAGUE_QUESTS = {
  /** Must match the trade league name in `lib/constants.ts` for the rows to show. */
  league: "Conquerors of Wraeclast",
  /** The one switch: `false` hides every league row and league glossary entry. */
  enabled: true,
} as const;

/** True while the league rows should show: switched on, and the league is still the site's current trade league. */
export function leagueQuestsActive(leagues: readonly string[] = LEAGUES): boolean {
  return LEAGUE_QUESTS.enabled && leagues[0] === LEAGUE_QUESTS.league;
}

export const UPGRADING_FORGEMARKS = [
  { name: "Sanguar Resin", formerName: "Crimson Copper", gear: "weapons and quivers" },
  { name: "Sanguar Thread", formerName: "Crimson Leather", gear: "armour and belts" },
  { name: "Sanguar Oil", formerName: "Crimson Silver", gear: "rings and amulets" },
] as const;

export const FORGEMARK_GUIDE_ID = "upgrading-forgemarks";

/** The two dated 1.0 league quest walkthroughs that agree on quest names, battles and treasuries. */
const QUEST_SOURCES = ["ConquestCapped (Dec 14)", "Gamertag Mythras (Dec 15)"];

type LeagueStep = Omit<CampaignStep, "verified" | "sources" | "tier">;

const quest = (step: LeagueStep): CampaignStep => ({ ...step, verified: "confirmed", sources: QUEST_SOURCES });

/** A Blood Basin quest whose zone players have found (owner's research, 2026-12-24; pages not opened). */
const foundBasin = (id: string, act: number, name: string, zone: string, where: string): CampaignStep => ({
  id,
  title: `${name}: use a Blood Basin`,
  zone,
  description: `Summon Varric, use the Blood Basin in ${where} and defeat the Sanguar Acolyte it calls.`,
  why: `Finishes Varric's Act ${act} quests. The Acolyte drops loot.`,
  verified: "confirmed",
  sources: ["ShowGamer (Dec 14)", "YouTube walkthroughs"],
});

/** A Blood Basin quest: the quest data names no zone, so the row says so and stays unverified. */
const bloodBasin = (id: string, act: number, name: string, guess: string): CampaignStep => ({
  id,
  title: `${name}: use a Blood Basin`,
  description: `Summon Varric, use a Blood Basin and defeat the Sanguar Acolyte it calls. The quest doesn't name the zone; guides guess ${guess}.`,
  why: `Finishes Varric's Act ${act} quests. No reward is listed yet.`,
  verified: "unverified",
  sources: QUEST_SOURCES,
});

export const leagueQuestRows: Partial<Record<CampaignAct["act"], CampaignStep[]>> = {
  1: [
    quest({
      id: "campaign-league-a1-call-to-arms",
      title: "A Call to Arms: free Varric and win the Act 1 battles",
      zone: "Clearfell",
      description:
        "Kill the guards at the prison caravan in Clearfell to free Varric, then win his four Act 1 battles: Forest Outpost, Corrupted Hamlet, Threatened Village and Ogham Prison.",
      why: "Starts your army. Gives Sanguar Resin and Sanguar Thread, plus each battle's treasury.",
      tips: ["Battles cost Supplies, which you pick up from guarded caches in campaign zones. Since 1.0.0c everyone in a party gets the full amount up to the end of Act 5."],
    }),
    quest({
      id: "campaign-league-a1-forged-in-blood",
      title: "Forged in Blood: unlock Varric's Reforging Bench",
      zone: "Mausoleum of the Praetor",
      description:
        "Open the hidden Blood Basin room in the Mausoleum of the Praetor, kill the Sanguar Acolyte and bring the Reforging Hammer back to Varric.",
      why: "Unlocks the league's Reforging Bench for Forgemark crafting, plus Sanguar Resin and an item level 8 weapon.",
    }),
    quest({
      id: "campaign-league-a1-knights-sword",
      title: "Return the Knight's Sword",
      zone: "Cemetery of the Eternals",
      description: "The sword drops in the Cemetery of the Eternals. Take it to the Knight's Grave statue there.",
      why: "Gives an Orb of Alchemy.",
    }),
    quest({
      id: "campaign-league-a1-restless-dead",
      title: "The Restless Dead: win the Crimson Cemetery battle",
      description: "Win Varric's battle at the Crimson Cemetery.",
      why: "Opens the Crypt Key treasury.",
    }),
  ],
  2: [
    quest({
      id: "campaign-league-a2-call-to-arms",
      title: "A Call to Arms: win the Act 2 battles",
      description: "Talk to Varric at the Ardura Caravan and win his four battles: Bandit Caravan, Fortified Gate, Sacred Temple and Arid Reservoir.",
      why: "Each battle opens a treasury or Reward Chests.",
    }),
    quest({
      id: "campaign-league-a2-taming-the-serpents",
      title: "Taming the Serpents: win the Serpent Clan siege",
      description:
        "Win the battle at the Serpent Clan Stronghold, the first siege battle. On the battle setup screen, drag the Trebuchet into the siege slot before you start.",
      why: "Opens the Serpent Key treasury.",
    }),
    foundBasin("campaign-league-a2-what-lies-sealed", 2, "What Lies Sealed", "Mawdun Mine", "the Mawdun Mine"),
  ],
  3: [
    quest({
      id: "campaign-league-a3-call-to-arms",
      title: "A Call to Arms: win the Act 3 battles",
      description: "Talk to Varric at the Ziggurat Encampment and win his two battles: Imperilled Encampment and Azak Village.",
      why: "Gives Reward Chests and opens the Azak Key treasury.",
    }),
    quest({
      id: "campaign-league-a3-leading-the-lost",
      title: "Leading the Lost: win the Ritual Site and Foreboding Village battles",
      description: "Win Varric's battles at the Menacing Ritual Site and Foreboding Village.",
      why: "Opens the Ritual Key and Cultist's Key treasuries.",
      tips: ["One guide reports a launch bug where Varric stops responding after both battles."],
    }),
    foundBasin("campaign-league-a3-blood-among-the-filth", 3, "Blood Among the Filth", "Gnawing Alcove", "the Gnawing Alcove, down the stone stairs in the Apex of Filth,"),
  ],
  4: [
    quest({
      id: "campaign-league-a4-call-to-arms",
      title: "A Call to Arms: win the Lost Men Ritual Site battle",
      description: "Talk to Varric in Kingsmarch and win the battle at the Lost Men Ritual Site.",
      why: "Opens the Lost Men Key treasury.",
    }),
    quest({
      id: "campaign-league-a4-march-of-the-kinfolk",
      title: "March of the Kinfolk: win the Kinfolk Bestiary battle",
      description: "Win Varric's battle at the Kinfolk Bestiary.",
      why: "Opens the Kinfolk Key treasury.",
    }),
    quest({
      id: "campaign-league-a4-way-of-war",
      title: "The Way of War: win the Embattled Tribe and Raider Village battles",
      description: "Win Varric's battles at the Embattled Tribe and the Raider Village.",
      why: "Gives Reward Chests and opens the Karui Key treasury.",
    }),
    bloodBasin("campaign-league-a4-blood-behind-bars", 4, "Blood Behind Bars", "the Ichor of Isolation or Solitary Confinement"),
  ],
  5: [
    quest({
      id: "campaign-league-a5-call-to-arms",
      title: "A Call to Arms: win the Act 5 battles",
      description: "Talk to Varric at The Hideaway and win his two battles: Enslavement Quarry and Twilight Watchtower.",
      why: "Opens the Quarry Key and Watchtower Key treasuries.",
    }),
    quest({
      id: "campaign-league-a5-eternal-servants",
      title: "Eternal Servants: win the Estate and Temple battles",
      description: "Win Varric's battles at the Garrisoned Estate and the Heretical Temple.",
      why: "Opens the Estate Key and Temple Key treasuries.",
    }),
    bloodBasin("campaign-league-a5-blood-beneath-the-tombs", 5, "Blood Beneath the Tombs", "the Sanguar Tomb"),
  ],
};

/** A one-line note for an act with no league quests. */
export const leagueActNotes: Partial<Record<CampaignAct["act"], string>> = {
  6: "Varric has no league quests in Act 6. His next one, claiming The Last Bastion, starts once you reach maps.",
};

/** League rows for one act; empty when the league rows are off. */
export function leagueQuestsForAct(act: CampaignAct["act"], leagues: readonly string[] = LEAGUES): CampaignStep[] {
  return leagueQuestsActive(leagues) ? (leagueQuestRows[act] ?? []) : [];
}

/** The league note for one act; undefined when the league rows are off. */
export function leagueNoteForAct(act: CampaignAct["act"], leagues: readonly string[] = LEAGUES): string | undefined {
  return leagueQuestsActive(leagues) ? leagueActNotes[act] : undefined;
}

export const LEAGUE_QUEST_STEP_IDS: string[] = Object.values(leagueQuestRows).flatMap((steps) => steps.map((s) => s.id));

/**
 * League glossary entries. Listed after the core glossary, so while the league is on, "Reforging Bench" in running
 * text means Varric's league bench, not the Act 3 Forgemaster's Bench. Sources: ConquestCapped's Reforging page
 * (Dec 13) and the Conquerors guide agree on the mechanics below.
 */
const LEAGUE_GLOSSARY: GlossaryTerm[] = [
  {
    id: "g-league-reforging-bench",
    matches: ["Reforging Bench"],
    term: "Reforging Bench (Conquerors league)",
    short: "Varric's league bench: turns the Forgemarked mods on a rare into new fractured mods.",
    definition:
      "Conquerors of Wraeclast league only, unlocked by Varric's Act 1 quest Forged in Blood. Each mark on a rare item becomes a new random mod from the item's pool, fractured so it can't be changed. An item can be reforged once. Not the Act 3 Forgemaster's Bench.",
  },
  {
    id: "g-league-forgemark",
    matches: ["Forgemark", "Forgemarks"],
    term: "Forgemark",
    short: "League currency: marks a mod on a rare item for the Reforging Bench to replace.",
    definition:
      "Conquerors of Wraeclast league only. Put on a mod you don't want, then reforge at Varric's bench. Upgrading Forgemarks (Sanguar Resin, Sanguar Thread and Sanguar Oil) raise the marked mod one tier instead, on items up to item level 35.",
  },
];

/** League glossary entries while the league rows are on; empty otherwise. */
export function leagueGlossary(leagues: readonly string[] = LEAGUES): GlossaryTerm[] {
  return leagueQuestsActive(leagues) ? LEAGUE_GLOSSARY : [];
}
