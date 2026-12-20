import type { EssenceEntry, PatchDelta, RegexEntry, TrialModifier } from "@/lib/types";
import type { DetailText } from "@/lib/detailMode";
import { digestSource, ggg10Source, guides10Source, patchSource, PATCH_1_0_0C_URL } from "./sourceMeta";

/**
 * 0.5.5 "Forbidden Rites" endgame reference: what changed from 0.5.0, the Trial
 * of Chaos rework, deterministic essence crafting and the in-game search
 * strings. Rows already confirmed elsewhere in the guide carry patchSource();
 * anything only the endgame update spec states is a digest claim, so it shows
 * as unverified until a patch note or video backs it.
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
      note: "0.5.5 rule from the 0.5.5 patch notes; 1.0 removal from the 1.0 endgame notes; repeat-kill points from https://exiledata.com/notes/1.0.0b.",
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
    source: patchSource(),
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
    before: "Failing a Nexus, or dying and respawning on its map boss, could stop the Corrupted Boss spawning.",
    now: "A failed Corrupted Nexus can be retried, and dying on the map boss no longer stops the Corrupted Boss spawning.",
    source: digestSource(SPEC_ONLY),
  },
  {
    id: "delta-expedition",
    system: "Runes of Aldur and Expedition",
    before: "League-only mechanic with no Expedition Tablets; needed Aldur's Saga, which stays Runes of Aldur-only.",
    now: "Core from Act 4, and 1 to 4 Expedition Tablets stack per map. They don't drop in Runes of Aldur.",
    source: patchSource(),
  },
  {
    id: "delta-hotfix-055c",
    system: "Hotfix 0.5.5c (2026-09-18)",
    before: "Not covered by this guide.",
    now: "A hotfix landed on 2026-09-18. Its changes, including whether the Soul Core Limit is per character or per item type, have not been read against the notes here.",
    source: digestSource("Dated in the project handoff only. The contents of the hotfix were not checked, so treat any 0.5.5 figure in this guide as possibly superseded."),
  },
  {
    id: "delta-delirium",
    system: "Delirium scaling and fog",
    before: "Pack count scaled to 200% Deliriousness; Grand Mirror spread fog to 8 to 16 maps.",
    now: "Pack count caps at 100% Deliriousness, but Monster Effectiveness and Rarity still scale to 200%. Grand Mirror spreads fog to exactly 10 maps, and Recurring Nightmares adds +30% Deliriousness.",
    source: patchSource({
      verified: "unverified",
      note: "The pack-count cap and 10-map fog spread match the 0.5.5 patch notes already used in this guide. The Recurring Nightmares +30% figure is only in the endgame update spec.",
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
    id: "delta-wildwood",
    system: "Forbidden Rites and Viridian Wildwood",
    before: "Viridian Wildwood was a standalone Unique Map.",
    now: "The Unique Map is disabled. Rituals spawn in every map and drop Sacred Blooms, which add the Viridian Wildwood (Azmeri Wisp trails) to a cluster of nearby Atlas maps.",
    source: digestSource(SPEC_ONLY),
  },
  {
    id: "delta-trials",
    system: "Trial of Chaos and Trial of Sekhemas",
    before: "Trial of Chaos had to be finished in one sitting, with corrupted rare trash rewards and no Atlas compensation.",
    now: "Pause and resume between rooms, a reward chest after every room, rewards limited to Currency and Soul Cores, and one Inscribed Ultimatum chains up to 30 rooms. Both Trials get inherent area-level pack, rarity and Exceptional item bonuses.",
    source: digestSource(SPEC_ONLY),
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
      pro: "GGG rebalanced phases 2 and 3 to be more challenging, with clearer warnings, after hotfixes fixed a phase 3 desync that dealt unseen damage and a main skill with no cooldown. Lumerius' phase 2 triple pulse slam now tracks you less, and Cannon Fire and Beam Barrages no longer aim exactly where you stand.",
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

export const trialOfChaosRules: string[] = [
  "Pause or leave between any two rooms, and resume later.",
  "A reward chest spawns after every room.",
  "Completion rewards are Currency and Soul Cores only. 17 new Soul Cores were added; attribute-conversion cores went from 20% to 40%.",
  "One Inscribed Ultimatum chains Floors 10, 20 and 30, which is how you reach all three Trialmaster Fates: Deadly, Cowardly and Victorious.",
];

export const trialOfChaosModifiers: TrialModifier[] = [
  { name: "Lethal Rares", detail: "+30 to 100% Rare Monsters.", tier: "free" },
  { name: "Monster Resistances", detail: "+10 to 50% resistances; also helps Rakiata's Flow users.", tier: "free" },
  { name: "Unstoppable Monsters", detail: "Free for most builds.", tier: "free" },
  { name: "Shielded Monsters", detail: "Free for most builds.", tier: "free" },
  { name: "Blood Globules", detail: "Take the lowest tier.", tier: "free" },
  { name: "Stalking Shade", detail: "Tier 1 to 2 only; avoid it in Soul Core rooms.", tier: "free" },
  { name: "Chaotic / Toxic Monsters", detail: "Only if you are Chaos Inoculated or Chaos-capped.", tier: "free" },
  { name: "Damaged Defences", detail: "20 to 80% less Armour, Evasion and Energy Shield.", tier: "avoid" },
  { name: "Reduced Resistances", detail: "-15 to -45% Elemental Resistances and -5 to -15% maximum at Tier 3 to 5.", tier: "avoid" },
  { name: "Reduced Recovery", detail: "20 to 80% less recovery rate.", tier: "avoid" },
  { name: "Time Paradox", detail: "Buffs expire 50 to 200% faster.", tier: "avoid" },
];

export const trialOfChaosWagers: string[] = [
  "Wager of the Future early: doubles the stack size of every currency reward offered from then on.",
  "Wager of the Present late: doubles all pending currency rewards once Divines are pending.",
  "Never take Wager of Rarity or Wager of Rerolling while you hold valuable pending currency.",
];

export const essenceRules: string[] = [
  "Lesser, normal and greater Essences turn a Magic (2-mod) item into a Rare with one guaranteed mod.",
  "Perfect and Corrupted Essences (Hysteria, Delirium, Horror, Insanity, Abyss) replace an existing random modifier on a Rare item.",
  "A Rare holds at most 3 prefixes and 3 suffixes, and a Perfect Essence cannot be used if the item already has a modifier from the same family.",
  "A prefix Perfect Essence on a Rare with 3 full prefixes always removes one of those prefixes, so your suffixes are safe. The same holds for a suffix Perfect Essence and 3 full suffixes.",
  "If the side you are slamming is not full, add Omen of Sinistral Crystallisation (forces a prefix to be removed) or Omen of Dextral Crystallisation (forces a suffix).",
  "Vaal Orb Essence crystals that hold cheap Perfect Essences: they can upgrade to the expensive Corrupted ones (Horror, Hysteria).",
];

const ESSENCE_SOURCE = digestSource(SPEC_ONLY);

export const essences: EssenceEntry[] = [
  { id: "ess-horror", name: "Essence of Horror", slot: "Gloves, Boots", modType: "Suffix", effect: "60 to 100% increased effect of socketed items, which doubles the effect of socketed Runes and Soul Cores.", source: ESSENCE_SOURCE },
  { id: "ess-hysteria", name: "Essence of Hysteria", slot: "Boots, Quiver, Gloves", modType: "Prefix on Boots and Quiver, suffix on Gloves", effect: "30% Movement Speed on Boots, 43 to 50% Bow Skill Damage on Quivers, 25 to 29% Critical Damage Bonus on Gloves.", source: ESSENCE_SOURCE },
  { id: "ess-abyss", name: "Essence of the Abyss", slot: "Any equipment", modType: "Prefix or suffix", effect: "Replaces a modifier with Mark of the Abyssal Lord; the next Desecrated currency removes the mark and reveals higher-tier modifiers than the one replaced.", source: ESSENCE_SOURCE },
  { id: "ess-battle", name: "Essence of Battle", slot: "Martial weapons, Bows", modType: "Suffix (Perfect)", effect: "+4 Attack Skill Levels on 1H weapons and Bows, +6 on 2H weapons and Crossbows. The regular essence is a weak Accuracy prefix.", source: ESSENCE_SOURCE },
  { id: "ess-enhancement", name: "Essence of Enhancement", slot: "Amulet", modType: "Prefix (Perfect)", effect: "20 to 30% increased Global Defences, which scales Armour, Evasion and Energy Shield together.", source: ESSENCE_SOURCE },
  { id: "ess-body", name: "Essence of the Body", slot: "Body Armour", modType: "Prefix (Perfect)", effect: "8 to 10% increased maximum Life. Slam it on a Body Armour with 3 prefixes and finished suffixes.", source: ESSENCE_SOURCE },
  { id: "ess-ruin", name: "Essence of Ruin", slot: "Body Armour", modType: "Prefix (Perfect)", effect: "10 to 15% of Physical Damage taken as Chaos, useful for Chaos Inoculation builds.", source: ESSENCE_SOURCE },
  { id: "ess-sorcery", name: "Essence of Sorcery", slot: "Wand, Staff", modType: "Prefix (Perfect)", effect: "+3 to all Spell Skill Levels on a Wand, +5 on a Staff. Cannot be used on Foci.", source: ESSENCE_SOURCE },
];

const REGEX_SOURCE = digestSource(
  "Strings and groupings from the 0.5.5 endgame update spec, citing a Reddit soft-brick thread and the Lolcohol regex guide. Every Atlas term is checked against the tree data in tests."
);

/** In-game search bars take at most 50 characters, quotes included. */
export const REGEX_MAX_LENGTH = 50;

export const regexStrings: RegexEntry[] = [
  { id: "rx-brick-1", label: "Soft bricks, group 1 (hard avoid)", where: "atlas", regex: '"Hiveseeding|Lost Architect|Uncommon Alliances"', source: { ...REGEX_SOURCE, asOfPatch: "1.0", note: "Updated for 1.0 Atlas tree (poe2db 1.0 data_us.json, fetched 2026-12-18); Survival of the Fittest and Escalating Rivalry were removed, with the exile-flee mod moved to Uncommon Alliances." } },
  {
    id: "rx-brick-2",
    label: "Soft bricks, group 2 (situational)",
    where: "atlas",
    regex: '"Armaments of Evil|Symbiotic|Childhood"',
    source: { ...REGEX_SOURCE, asOfPatch: "1.0", note: "Updated for 1.0 Atlas tree (poe2db 1.0 data_us.json, fetched 2026-12-18); Man Trap and Mysterious Transference were removed, Living Metal was replaced by Symbiotic Strongboxes." },
  },
  { id: "rx-brick-3", label: "Soft bricks, group 3 (rippy boss scaling)", where: "atlas", regex: '"Draíocht|Bring Forth"', source: { ...REGEX_SOURCE, asOfPatch: "1.0", note: "Updated for 1.0 Atlas tree (poe2db 1.0 data_us.json, fetched 2026-12-18); Hunt the Apex → Light of the Draíocht, Bring Me Your Leader → Bring Forth the Unseen, Worthy Hunter removed." } },
  { id: "rx-sustain", label: "Early sustain and tablet rush", where: "atlas", regex: '"waystone|tablet|effective"', source: REGEX_SOURCE },
  { id: "rx-multipliers", label: "Generic loot multipliers", where: "atlas", regex: '"rare monster|pack size|rarity|ex"', source: REGEX_SOURCE },
  { id: "rx-crossbow", label: "Crossbow, boots and flat attack filter", where: "stash", regex: '"!quiver" "sbo|ent sp|to att"', source: REGEX_SOURCE },
  { id: "rx-boots", label: "Early mapping boots, life and resistance gear", where: "stash", regex: '"ent sp|resist|maximum life"', source: REGEX_SOURCE },
];
