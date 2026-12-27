import type { EssenceEntry, PatchDelta, RegexEntry, SourcedLine, TrialModifier } from "@/lib/types";
import type { DetailText } from "@/lib/detailMode";
import { digestSource, gameData10Source, ggg10Source, guides10Source, patchSource, PATCH_1_0_0C_URL, PATCH_1_0_1_URL, research10Source } from "./sourceMeta";

/**
 * 0.5.5 endgame reference: what changed from 0.5.0, the Trial of Chaos rules,
 * deterministic essence crafting and the in-game search strings. Rows already
 * confirmed elsewhere in the guide carry patchSource(), and Trial of Chaos facts
 * that dated 1.0 guides repeat carry guides10Source(). Anything only the endgame
 * update spec states is a digest claim, so it shows as unverified until a patch
 * note or video backs it. Rows about the Forbidden Rites league itself are gone:
 * it ended on 2026-12-11.
 */
const SPEC_ONLY =
  "From the 0.5.5 endgame update spec, which cites the official patch notes and creator guides. Not re-read against them here.";

export const patchDeltas: PatchDelta[] = [
  {
    id: "delta-fortress-unlock",
    system: "Precursor Fortress full unlock",
    before: "Arbiter of Divinity ×5, each kill unlocking one Cardinal Device region (~40 points).",
    now: "0.5.5: 2 kills, the second completing the whole Fortress. 1.0 removed that: no kill completes the Fortress, and every Arbiter kill grants Atlas points (1.0.0b Hotfix 2).",
    source: patchSource({
      verified: "unverified",
      note: "0.5.5 rule from the 0.5.5 patch notes; 1.0 removal from the 1.0 endgame notes; repeat-kill points from https://exiledata.com/notes/1.0.0b. Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27.",
    }),
  },
  {
    id: "delta-hall-spawns",
    system: "Matriarch and Patriarch Halls",
    before: "Spawned deep in the outer Atlas fog.",
    now: "Spawn much closer to the Ziggurat Refuge, always as a pair, visible as a smooth orange beam in the fog.",
    source: digestSource(SPEC_ONLY),
  },
  {
    id: "delta-boss-resists",
    system: "Pinnacle boss resistances",
    before: "Arbiter of Ash, Arbiter of Divinity, Omniphobia and Raven Trickster all had +75% All Elemental Resistances.",
    now: "Ash resists fire and is weak to cold. Divinity has 45% Lightning Resistance and is weak to fire (0% Cold); Omniphobia and Raven Trickster lost All Elemental Resistance.",
    source: patchSource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "delta-rakiata",
    system: "Rakiata's Flow",
    before: "A near-mandatory chase gem that inverted the +75% boss resistances.",
    now: "Unequip it on Fire or Tri-Elemental (Trinity) builds against Arbiter of Divinity: inverting Fire Vulnerability gives it positive Fire Resistance. Lightning builds bring Lightning Exposure or a curse instead.",
    source: digestSource(SPEC_ONLY),
  },
  {
    id: "delta-corrupted-nexus",
    system: "Corrupted Nexus failures",
    before: "Failing a Nexus could stop the Corrupted Boss spawning.",
    now: "You can retry it. Each death uses one revive; when they run out, open it again with a new Waystone that has at least 4 modifiers.",
    source: research10Source("ConquestCapped and Dving 1.0 Corrupted Nexus guides (Dec 13)."),
  },
  {
    id: "delta-expedition",
    system: "Runes of Aldur and Expedition",
    before: "League-only mechanic with no Expedition Tablets; needed Aldur's Saga, which stays Runes of Aldur-only.",
    now: "Core from Act 4, and 1 to 4 Expedition Tablets stack per map. They don't drop in Runes of Aldur.",
    source: patchSource({ verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "delta-delirium",
    system: "Delirium scaling and fog",
    before: "Pack count scaled to 200% Deliriousness; Grand Mirror spread fog to 8 to 16 maps.",
    now: "Pack count caps at 100% Deliriousness, but Monster Effectiveness and Rarity still scale to 200%. Grand Mirror spreads fog to 10 maps, and Recurring Nightmares adds +30% Deliriousness and 4 more maps.",
    source: patchSource({
      verified: "unverified",
      note: "Pack-count cap and fog spread from the 0.5.5 patch notes; Recurring Nightmares from the 1.0 Atlas tree (https://poe2db.tw/us/Delirium, read 2026-12-23). Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27.",
    }),
  },
  {
    id: "delta-azmeri",
    system: "Azmeri Spirits and Wisps",
    before: "Pandora's Box and The Deadliest Hunt released or chained Azmeri Spirits for near-infinite party loot.",
    now: "Spirit re-manifestation scales with Monster Empowerment (1% per 2%, split across spirits). Pandora's Box is +15% Strongbox Rarity; The Deadliest Hunt is +15% Unique drop chance on Rogue Exiles.",
    source: digestSource(SPEC_ONLY),
  },
  {
    id: "delta-trials",
    system: "Trial of Chaos",
    before: "Had to be finished in one sitting, with corrupted rare trash rewards.",
    now: "You can leave and resume from the same room, completion rewards are Currency and Soul Cores, and one 10-trial Inscribed Ultimatum can continue twice, to 30 rooms.",
    source: guides10Source(
      "TimeSaver's Trial of Chaos guide (Dec 18, 2026, 1.0.0c) gives all three; ConquestCapped's (Dec 12, 2026) gives the rewards and the 30 rooms, and says the rules carry over into 1.0. The older behaviour is from the 0.5.5 endgame update spec.",
    ),
  },
  {
    id: "delta-trials-bonuses",
    system: "Trial of Chaos reward chests",
    before: "Rooms didn't each end in a reward chest.",
    now: "A reward chest spawns after every Trial of Chaos room.",
    source: guides10Source("Maxroll's (Dec 14) and Ninth Sky's (Dec 17) 1.0 Trial of Chaos guides both date it to 0.5.5."),
  },
];

/**
 * The six maps that 1.0 made failable: die in one and you can't run it again.
 * Named in the 1.0 endgame patch notes (poe2k's copy, Dec 11) and poe-vault's 1.0 Atlas article.
 */
export const FAILABLE_MAPS_1_0 = [
  "The Jade Isles",
  "Sacred Reservoir",
  "Derelict Mansion",
  "Sealed Vault",
  "The Patriarch Halls",
  "The Matriarch Halls",
] as const;

const ATLAS_1_0 =
  "1.0 endgame patch notes (poe2k copy, Dec 11), poe-vault's 1.0 Atlas article, TheClick (Dec 11) and pathofexile2guides.wiki (Dec 13) agree.";

/**
 * 0.5.5 rules on this checklist that 1.0 overturned. Shown above the 0.5.5
 * panel so a player on 1.0 sees what no longer holds before reading the steps.
 * Only what two or more dated 1.0 pages agree on goes here.
 */
export const oneZeroDeltas: PatchDelta[] = [
  {
    id: "delta-1-0-atlas-points",
    system: "Core Atlas points",
    before: "Fortress maps, wall towers and mechanic quests gave points, and the second Arbiter of Divinity kill unlocked the rest.",
    now: "75 points fill the core tree. They come from Fortress maps marked with an icon, Fortress quest rewards and every Arbiter kill. There are more of those maps than you need, so many are optional.",
    source: guides10Source(ATLAS_1_0),
  },
  {
    id: "delta-1-0-fortress-autocomplete",
    system: "Fortress auto-completion",
    before: "The second, non-quest Arbiter of Divinity kill completed the whole Fortress and unlocked every Atlas point at once.",
    now: "Removed. Fortress maps are no longer completed for you, so you earn each core point by clearing its marked map or quest. Every Arbiter kill grants Atlas points since 1.0.0b Hotfix 2: 3 per kill by two 1.0 guides, a number GGG hasn't published.",
    source: guides10Source(ATLAS_1_0),
  },
  {
    id: "delta-1-0-league-trees",
    system: "League mechanic trees",
    before: "A league pinnacle kill (Kulemak, Atziri and the rest) gave about 6 Atlas points.",
    now: "Each league mechanic has its own tree and its own points, apart from the core 75. A league pinnacle kill gives 3 points to its tree. Expedition keeps its old award.",
    source: guides10Source(ATLAS_1_0),
  },
  {
    id: "delta-1-0-failable-maps",
    system: "Maps that fail on death",
    before: "Not covered by this guide.",
    now: `Six maps now fail if you die in them, and you can't run them again: ${FAILABLE_MAPS_1_0.join(", ")}.`,
    source: guides10Source(
      "Named in the 1.0 endgame patch notes (poe2k copy, Dec 11) and poe-vault's 1.0 Atlas article; the Conquerors of Wraeclast guide lists the same six.",
    ),
  },
  {
    id: "delta-1-0-forgemaster-bench",
    system: "Waystone bench name",
    before: "The Act 3 bench that turns 3 Waystones into 1 of the next tier was the Reforging Bench.",
    now: "It's the Forgemaster's Bench, from Oswald after Mektul in Act 3. \"Reforging Bench\" now means Varric's Conquerors league bench, which does something else.",
    source: guides10Source(
      "ConquestCapped's Act 3 and Reforging pages (Dec 13) and pathofexile2guides.wiki (Dec 13) give the rename; the Conquerors of Wraeclast guide agrees.",
    ),
  },
];

const NOTES_1_0_0C = `GGG's 1.0.0c patch notes (${PATCH_1_0_0C_URL}, posted Dec 17, read 2026-12-20).`;

/** A 1.0.0c change, with Basic and Pro text for the "now" side. */
export type PatchDeltaDetail = Omit<PatchDelta, "now"> & { now: DetailText };

/**
 * What GGG's 1.0.0c patch (Dec 17) changed on top of 1.0.0, read from GGG's own notes. Desert Adept is
 * covered on the Atlas page (#112), and the Sanguar currency names on Campaign.
 */
export const oneZeroZeroCDeltas: PatchDeltaDetail[] = [
  {
    id: "delta-1-0-0c-maps",
    system: "Ten endgame maps are back",
    before: "In 1.0.0 these maps were switched off, and the Map Device sent you to an existing map instead.",
    now: {
      basic: "Cabaret, Cloister, Colony, Domicile, Ghetto, Mausoleum, Mezzanine, Plaza, Septic and Wharf are back on the Atlas. Each has an endgame version of an Act 5 boss.",
      pro: "Cabaret, Cloister, Colony, Domicile, Ghetto, Mausoleum, Mezzanine, Plaza, Septic and Wharf are back on the Atlas, each with an endgame version of an Act 5 boss. The Estate, Farmlands and Prison hideouts can now turn up on the Atlas, and the rest of the new Act 5 and 6 monsters now spawn in endgame maps.",
    },
    source: ggg10Source("1.0.0c", NOTES_1_0_0C),
  },
  {
    id: "delta-1-0-0c-troops",
    system: "Conquerors troops and Gold",
    before: "Recruiting and upgrading troops in endgame cost full Gold, and nothing paid back units lost in a battle.",
    now: {
      basic: "Troops cost half the Gold in endgame, and every endgame Conquerors mission ends with a Gold cache for the map owner.",
      pro: "Recruiting and upgrading troops in endgame costs half the Gold, and every endgame Conquerors mission ends with a Gold cache for the map owner only. Recruitment Outposts on the Atlas now also offer Veteran troops (50% more Army Power) and Elite troops (100% more). A mission that needs a Siege Weapon now says so on its popup.",
    },
    source: ggg10Source("1.0.0c", NOTES_1_0_0C),
  },
  {
    id: "delta-1-0-0c-supplies",
    system: "Conquerors Supplies",
    before: "In a party, a Supplies chest gave its full amount only to the area owner; everyone else got half.",
    now: {
      basic: "Up to the end of Act 5, everyone in the party gets the full Supplies from a chest. In endgame maps, Supplies show up once you kill the boss and find the checkpoints.",
      pro: "Up to the end of Act 5, every party member gets the full Supplies from a chest; later areas still halve it for anyone who isn't the owner. In endgame maps, Supplies are revealed with the other content once the boss is dead and the checkpoints are found. Commanders can also get Verisium Alloys from maps run with Expedition Tablets.",
    },
    source: ggg10Source("1.0.0c", NOTES_1_0_0C),
  },
  {
    id: "delta-1-0-0c-breach-hives",
    system: "Unstable Breaches and Breach Hives",
    before: "A Breach Hive in a map kept Unstable Breaches out of it.",
    now: {
      basic: "Unstable Breaches can now spawn in the same map as a Breach Hive.",
      pro: "Unstable Breaches can now spawn in the same map as a Breach Hive, which takes away the main cost of Reactive Hiveseeding. Whether a Hive still wastes Breach Tablet charges hasn't been checked on 1.0.0c.",
    },
    source: ggg10Source("1.0.0c", NOTES_1_0_0C),
  },
  {
    id: "delta-1-0-0c-final-boss",
    system: "Final Act 6 boss",
    before: "Phase 3 could kill you with damage you couldn't see, and one of the boss's main skills had no cooldown.",
    now: {
      basic: "Phases 2 and 3 are harder overall but easier to read, and the unseen-damage bug is fixed.",
      pro: "GGG rebalanced phases 2 and 3 to be more challenging, with clearer warnings, after hotfixes fixed a phase 3 desync that dealt unseen damage and a main skill with no cooldown. Separately, for Lumerius, the Act 5 boss: the phase 2 triple pulse slam tracks you less, and Cannon Fire and Beam Barrages no longer aim exactly where you stand.",
    },
    source: ggg10Source("1.0.0c", NOTES_1_0_0C),
  },
  {
    id: "delta-1-0-0c-arbiter-cutscene",
    system: "Arbiter of Ash Atlas node",
    before: "Doryani's cutscene after Arbiter of Ash played only once, so a missed Atlas node completion stayed missed.",
    now: {
      basic: "If the Atlas node didn't complete after Arbiter of Ash, kill it again: Doryani's cutscene now plays after later kills too.",
    },
    source: ggg10Source("1.0.0c", NOTES_1_0_0C),
  },
  {
    id: "delta-1-0-0c-serpent-shaman",
    system: "Serpent Shaman curse",
    before: "Its Vulnerability curse took -42,000 Total Armour off players at monster level 80.",
    now: {
      basic: "Its Vulnerability curse takes far less Armour off you now.",
      pro: "Its Vulnerability curse now applies -9,300 Total Armour to players at monster level 80, down from -42,000.",
    },
    source: ggg10Source("1.0.0c", NOTES_1_0_0C),
  },
];

const RESEARCH_1_0_1 = research10Source("Patch 1.0.1 (Dec 23), from PoE2DB's copy of the notes.", { asOfPatch: "1.0.1" });
/** GGG's 1.0.1 notes, read on PoE2DB's and poepatchnotes.com's copies because GGG's own pages need a browser. */
const NOTES_1_0_1 = `GGG's 1.0.1 patch notes (${PATCH_1_0_1_URL}, posted Dec 23), read on PoE2DB's and poepatchnotes.com's copies on 2026-12-27.`;

/**
 * What 1.0.1 (Dec 23) changed in the endgame, checked against GGG's notes and Hotfixes 1 to 5 on 2026-12-27. The
 * tablet row's city-map advice is research. Secrets of the Ancients' new Restricted Room isn't listed: Hotfix 5 turned
 * it off until GGG brings it back.
 */
export const oneZeroOneDeltas: PatchDeltaDetail[] = [
  {
    id: "delta-1-0-1-sevira",
    system: "Sevira, Sovereign of Silas",
    before: "Not a full pinnacle boss.",
    now: {
      basic: "Now a full pinnacle boss: 50% more life, unlimited revives and pinnacle loot.",
      pro: "Now a full pinnacle boss: 50% more life, Corrupted Blood on several skills, unlimited revives and pinnacle loot. You can't pause during the fight.",
    },
    source: ggg10Source("1.0.1", NOTES_1_0_1),
  },
  {
    id: "delta-1-0-1-armaments",
    system: "Armaments of Evil (Atlas, Abyss)",
    before: "Always added a Desecrated modifier to Tier 5 rares from Abyssal monsters, so this site listed it as a trap.",
    now: {
      basic: "Now lets you choose one of three effects for those rares, so it's off the trap list.",
      pro: "Now a Multi-Choice node with three effects for those rares, so it's off the trap list.",
    },
    source: ggg10Source("1.0.1", NOTES_1_0_1),
  },
  {
    id: "delta-1-0-1-on-the-wind",
    system: "On the Wind (Atlas, Azmeri Spirits)",
    before: "Had no option to hold Azmeri Spirits in place.",
    now: {
      basic: "Can now trap Azmeri Spirits in brambles until you release them.",
      pro: "Has a new option that traps Azmeri Spirits in brambles until you release them.",
    },
    source: ggg10Source("1.0.1", NOTES_1_0_1),
  },
  {
    id: "delta-1-0-1-mausoleum",
    system: "Mausoleum map boss",
    before: "A long Blighted Core phase came before the boss.",
    now: { basic: "That phase is gone, so you fight the Ravaging Blightfiend straight away." },
    source: ggg10Source("1.0.1", NOTES_1_0_1),
  },
  {
    id: "delta-1-0-1-conquerors",
    system: "Conquerors battles and Commanders",
    before: "After an army wipe you respawned at a checkpoint, and Commanders cost more to send to queued maps.",
    now: {
      basic: "A Reattempt Battle button restarts a lost battle with all your troops. Commanders cost less, and Beckoning Warlords needs T15+ maps.",
      pro: "A Reattempt Battle button restarts a lost battle with all your troops. Sending Commanders to queued maps costs less power, and they resume queued maps once you meet the requirements. Beckoning Warlords needs T15+ maps.",
    },
    source: ggg10Source("1.0.1", NOTES_1_0_1),
  },
  {
    id: "delta-1-0-1-tablets",
    system: "Tablets with reduced effect",
    before: "\"Reduced Effect of Tablet Explicit Modifiers\" wasn't rounded up.",
    now: { basic: "Those reduced stats now round up, which helps most when you stack 4 tablets on a city map." },
    source: RESEARCH_1_0_1,
  },
];

const TRIAL_RULES_SOURCE = guides10Source(
  "TimeSaver's Trial of Chaos guide (Dec 18, 2026) and ConquestCapped's (Dec 12).",
);
const FATES_SOURCE = guides10Source("Maxroll (Dec 14), Ninth Sky (Dec 17) and ConquestCapped (Dec 12) 1.0 guides agree.");
const CHEST_SOURCE = guides10Source("Maxroll (Dec 14) and Ninth Sky (Dec 17) 1.0 guides.");

export const trialOfChaosRules: SourcedLine[] = [
  { text: "You can leave and resume later from the same room.", source: TRIAL_RULES_SOURCE },
  { text: "Completion rewards are Currency and Soul Cores.", source: TRIAL_RULES_SOURCE },
  { text: "One 10-trial Inscribed Ultimatum can continue twice, to 30 rooms.", source: TRIAL_RULES_SOURCE },
  {
    text: "Each room-10 boss drops one Trialmaster Fate: Uxmal the Cowardly, Bahlak the Deadly, Chetza the Victorious. Continuing to rooms 20 and 30 brings the other two bosses.",
    source: FATES_SOURCE,
  },
  {
    text: "17 new Soul Cores were added, and attribute-conversion cores went from 20% to 40%.",
    source: digestSource(SPEC_ONLY),
  },
  { text: "A reward chest spawns after every room.", source: CHEST_SOURCE },
];

const MOD_SOURCE = gameData10Source(
  "Effects from https://poe2db.tw/us/Ultimatum, read 2026-12-23; take or avoid from ConquestCapped's 1.0 modifier guide (Dec 12).",
);
const mod = (name: string, tier: TrialModifier["tier"], detail: string): TrialModifier => ({ name, tier, detail, source: MOD_SOURCE });

export const trialOfChaosModifiers: TrialModifier[] = [
  mod("Lethal Rares", "free", "+30 to 100% Rare Monsters; the top tier also gives Rares an extra modifier."),
  mod("Monster Resistances", "free", "+10 to 50% monster resistances. Free for physical builds; elemental and chaos builds lose damage."),
  mod("Unstoppable Monsters", "free", "Free unless your build relies on stuns, freezes or slows."),
  mod("Shielded Monsters", "free", "Free with decent damage."),
  mod("Blood Globules", "free", "Dodge roll just before a globule falls."),
  mod("Stalking Shade", "free", "Tier 1 is easy to outrun; avoid it before Soul Core rooms."),
  mod("Chaotic / Toxic Monsters", "free", "Free with Chaos Inoculation; otherwise raise Chaos Resistance, or bring Antidote and Staunching Charms."),
  mod("Time Paradox", "free", "Buffs expire 50 to 200% faster. Harmless if you don't rely on buffs."),
  mod("Damaged Defences", "avoid", "20 to 80% less Armour, Evasion and Energy Shield."),
  mod("Reduced Resistances", "avoid", "-15 to -55% Elemental Resistances, and -5 to -15% maximum from tier 3."),
  mod("Reduced Recovery", "avoid", "20 to 80% less recovery rate."),
];

const WAGER_SOURCE = gameData10Source("Wager effects from https://poe2db.tw/us/Ultimatum, read 2026-12-23.");

export const trialOfChaosWagers: SourcedLine[] = [
  { text: "Wager of the Future: currency rewards offered from then on have double stacks, and offered modifiers come one tier higher.", source: WAGER_SOURCE },
  { text: "Wager of the Present: doubles all pending currency and raises every chosen modifier one tier. Take it with valuable currency pending.", source: WAGER_SOURCE },
  { text: "Never take Wager of Rarity (destroys pending rewards) or Wager of Rerolling (rerolls them) while you hold valuable pending currency.", source: WAGER_SOURCE },
];

const ESSENCE_PAGE = "https://poe2db.tw/us/Essence";
const ESSENCE_SOURCE = gameData10Source(
  `Values from ${ESSENCE_PAGE} and Path of Building's Essence data (PoB2 fe64d19), read 2026-12-23.`,
);
const AFFIX_SOURCE = guides10Source("ConquestCapped (Dec 13) and AllThings.How (Dec 23) 1.0 crafting guides.");

export const essenceRules: SourcedLine[] = [
  { text: "Lesser, normal and Greater Essences turn a Magic item into a Rare with one guaranteed mod.", source: ESSENCE_SOURCE },
  { text: "Perfect and Corrupted Essences (Hysteria, Delirium, Horror, Insanity, Abyss) replace a random modifier on a Rare item.", source: ESSENCE_SOURCE },
  { text: "A Rare holds at most 3 prefixes and 3 suffixes, and one modifier from an Essence or Alloy (the Astrid's Creativity rune allows a second).", source: AFFIX_SOURCE },
  {
    text: "A prefix Perfect Essence on a Rare with 3 full prefixes always removes one of those prefixes, so your suffixes are safe. The same holds for a suffix Perfect Essence and 3 full suffixes.",
    source: digestSource(SPEC_ONLY),
  },
  { text: "Omen of Sinistral Crystallisation makes your next Perfect or Corrupted Essence remove only a prefix; Omen of Dextral Crystallisation, only a suffix.", source: ESSENCE_SOURCE },
  { text: "Vaal Orb Essence crystals that hold cheap Perfect Essences: they can upgrade to the expensive Corrupted ones (Horror, Hysteria).", source: digestSource(SPEC_ONLY) },
];

export const essences: EssenceEntry[] = [
  { id: "ess-horror", name: "Essence of Horror", slot: "Gloves, Boots", modType: "Suffix", effect: "60% increased effect of socketed Augment items, such as Runes and Soul Cores.", source: ESSENCE_SOURCE },
  { id: "ess-hysteria", name: "Essence of Hysteria", slot: "Boots, Quiver, Gloves and more", modType: "Prefix on Boots and Quiver, suffix on Gloves", effect: "30% Movement Speed on Boots, 36 to 40% Bow Skill Damage on Quivers, 25 to 29% Critical Damage Bonus on Gloves.", source: ESSENCE_SOURCE },
  { id: "ess-abyss", name: "Essence of the Abyss", slot: "Any equipment", modType: "Prefix or suffix", effect: "Replaces a modifier with Mark of the Abyssal Lord; Desecrating the item then swaps the mark for an unrevealed Desecrated modifier of a higher tier.", source: ESSENCE_SOURCE },
  { id: "ess-battle", name: "Essence of Battle", slot: "Martial weapons, Bows", modType: "Suffix (Perfect)", effect: "+2 Attack Skill Levels on 1H weapons and Bows, +3 on 2H weapons and Crossbows. The regular essence adds Accuracy as a prefix.", source: ESSENCE_SOURCE },
  { id: "ess-enhancement", name: "Essence of Enhancement", slot: "Amulet", modType: "Prefix (Perfect)", effect: "20 to 30% increased Global Defences, which scales Armour, Evasion and Energy Shield together.", source: ESSENCE_SOURCE },
  { id: "ess-body", name: "Essence of the Body", slot: "Body Armour", modType: "Prefix (Perfect)", effect: "8 to 10% increased maximum Life.", source: ESSENCE_SOURCE },
  { id: "ess-ruin", name: "Essence of Ruin", slot: "Body Armour", modType: "Prefix (Perfect)", effect: "10 to 15% of Physical Damage from Hits taken as Chaos, useful for Chaos Inoculation builds.", source: ESSENCE_SOURCE },
  { id: "ess-sorcery", name: "Essence of Sorcery", slot: "Wand, Staff", modType: "Prefix (Perfect)", effect: "+2 to all Spell Skill Levels on a Wand, +3 on a Staff. Cannot be used on Foci.", source: ESSENCE_SOURCE },
];

const REGEX_SOURCE = digestSource(
  "Strings and groupings from the 0.5.5 endgame update spec, citing a Reddit soft-brick thread and the Lolcohol regex guide. Every Atlas term is checked against the tree data in tests."
);

/** In-game search bars take at most 250 characters, quotes included (ConquestCapped, loottier and 177shop, 1.0). */
export const REGEX_MAX_LENGTH = 250;

/** Strings whose terms were checked against 1.0 game data. No 1.0 guide prints these exact strings. */
const CHECKED_STRING = (against: string) =>
  gameData10Source(`Terms checked against ${against} (PoB2 fe64d19), 2026-12-23; search syntax as in ConquestCapped's 1.0 regex guide.`);

export const regexStrings: RegexEntry[] = [
  { id: "rx-brick-1", label: "Soft bricks, group 1 (hard avoid)", where: "atlas", regex: '"Hiveseeding|Lost Architect|Uncommon Alliances"', source: { ...REGEX_SOURCE, asOfPatch: "1.0", note: "Updated for 1.0 Atlas tree (poe2db 1.0 data_us.json, fetched 2026-12-18); Survival of the Fittest and Escalating Rivalry were removed, with the exile-flee mod moved to Uncommon Alliances." } },
  {
    id: "rx-brick-2",
    label: "Soft bricks, group 2 (situational)",
    where: "atlas",
    regex: '"Symbiotic|Childhood"',
    source: { ...REGEX_SOURCE, asOfPatch: "1.0", note: "Updated for 1.0 Atlas tree (poe2db 1.0 data_us.json, fetched 2026-12-18); Man Trap and Mysterious Transference were removed, Living Metal was replaced by Symbiotic Strongboxes." },
  },
  { id: "rx-brick-3", label: "Soft bricks, group 3 (rippy boss scaling)", where: "atlas", regex: '"Draíocht|Bring Forth"', source: { ...REGEX_SOURCE, asOfPatch: "1.0", note: "Updated for 1.0 Atlas tree (poe2db 1.0 data_us.json, fetched 2026-12-18); Hunt the Apex → Light of the Draíocht, Bring Me Your Leader → Bring Forth the Unseen, Worthy Hunter removed." } },
  { id: "rx-sustain", label: "Early sustain and tablet rush", where: "atlas", regex: '"waystone|tablet|effective"', source: CHECKED_STRING("the Atlas tree\'s node text") },
  { id: "rx-multipliers", label: "Generic loot multipliers", where: "atlas", regex: '"rare monster|pack size|rarity|ex"', source: REGEX_SOURCE },
  { id: "rx-crossbow", label: "Crossbow, boots and flat attack filter", where: "stash", regex: '"!quiver" "sbo|ent sp|to att"', source: CHECKED_STRING("item modifier text") },
  { id: "rx-boots", label: "Early mapping boots, life and resistance gear", where: "stash", regex: '"ent sp|resist|maximum life"', source: CHECKED_STRING("item modifier text") },
];
