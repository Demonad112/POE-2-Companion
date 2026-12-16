import type { GlossaryTerm } from "@/lib/types";
import { leagueGlossary } from "@/data/leagueQuests";

/**
 * Endgame vocabulary a player meets in their first hours of mapping. Plain
 * definitions only — anything a creator video settles lives in the roadmap
 * with its citation, and these point there.
 */
const coreGlossary: GlossaryTerm[] = [
  {
    id: "g-waystone",
    term: "Waystone",
    short: "The item that opens a map. Higher tier means a harder map and better loot.",
    definition:
      "The key that opens a map. Its tier sets the area level (T1 = 65, T15 = 79); its rolled mods only make the map harder, while its built-in stat raises rewards.",
    seeStepId: "step-waystone-engine",
  },
  {
    id: "g-powerful-boss",
    matches: ["Powerful Map Boss", "Powerful boss"],
    term: "Powerful Map Boss",
    short: "Red demon icon on a map node. Its boss drops a higher-tier Waystone.",
    definition:
      "A map node with a red demon icon. Its boss drops a Waystone one tier higher — the only way up besides the Forgemaster's Bench (3→1).",
    seeStepId: "step-hilda-contract",
  },
  {
    id: "g-reforge",
    matches: ["forgemaster's bench", "reforge bench"],
    term: "Forgemaster's Bench (3→1)",
    short: "Act 3 bench: trade 3 Waystones for 1 of the next tier.",
    definition:
      "Unlocked by killing Mektul in Act 3. Three Waystones of one tier become one of the next tier. Called the Reforging Bench before 1.0.",
    seeStepId: "step-waystone-engine",
  },
  {
    id: "g-tablet",
    matches: ["Precursor Tablet", "Tablet"],
    term: "Tablet (Precursor Tablet)",
    short: "Slot it into a Waystone for a free bonus or mechanic in that map.",
    definition:
      "Slots into a Waystone to add a mechanic or bonus to that map, with no downside. Magic Waystones hold 1, rares with 3+ mods hold 2, and six-mod Waystones hold 3.",
  },
  {
    id: "g-overseer-tablet",
    term: "Overseer Tablet",
    short: "Turns a normal map boss into a Powerful one, so it drops a better Waystone.",
    definition:
      "Unlocked by Eons of Domination. Put it on a map without a powerful boss to make that map's boss Powerful, so it can drop a higher-tier Waystone.",
    seeStepId: "step-sustain-cluster",
  },
  {
    id: "g-atlas-points",
    matches: ["Atlas passive point", "Atlas point"],
    term: "Atlas passive points",
    short: "Points for the Atlas tree that boost your maps. They can't be refunded.",
    definition:
      "Spent on the Atlas tree to improve your maps, and they can't be refunded. In 1.0 the core tree takes 75, earned only from Fortress maps marked with an icon and from quest objectives. Each league mechanic has its own tree and points; a league pinnacle kill gives 3, except Expedition's.",
    seeStepId: "step-atlas-rules",
  },
  {
    id: "g-fortress",
    matches: ["Precursor Fortress"],
    term: "Precursor Fortress",
    short: "The walled centre of the Atlas, where the main endgame quest lives.",
    definition:
      "The walled region at the centre of the Atlas holding the main quest: Ancient Gateway, Burning Monolith, East/West Gateways, Enigma Chambers and the Origin Tower.",
    seeStepId: "step-precursor-tower",
  },
  {
    id: "g-crisis-fragment",
    matches: ["Crisis Fragment"],
    term: "Crisis Fragments",
    short: "The three keys for the Arbiter of Ash fight.",
    definition:
      "Ancient, Faded and Weathered: the three keys for the Arbiter of Ash. The quest gives you two; the non-quest fight needs all three from Citadels or the exchange.",
    seeStepId: "step-enigma-chambers",
  },
  {
    id: "g-citadel",
    term: "Citadel",
    short: "A map under a huge coloured beam. Its boss drops a Crisis Fragment.",
    definition:
      "A special map marked by a massive coloured beam, guarded by a boss that drops a Crisis Fragment. Enigma Chambers are smaller versions.",
  },
  {
    id: "g-origin-core",
    matches: ["Origin Core"],
    term: "Origin Core (Cradle + Spark)",
    short: "The key for the Arbiter of Divinity, built from two Hall drops.",
    definition:
      "The key for the Arbiter of Divinity, made from an Origin Cradle (Matriarch Hall) and an Origin Spark (Patriarch Hall). Both Halls fail if you die in them (1.0).",
    seeStepId: "step-repeat-divinity-loop",
  },
  {
    id: "g-masters",
    matches: [],
    term: "Masters (Doryani, Hilda, Jado)",
    short: "Doryani, Hilda and Jado: NPCs you pick per map setup, each with their own perks.",
    definition:
      "Three NPCs with their own point trees; you pick one per map setup. Hilda suits boss rushes and Omen Abyss, Jado unique and Lineage hunts, Doryani safety and biome control.",
    seeStepId: "step-chain-doryani",
  },
  {
    id: "g-corrupted-nexus",
    term: "Corrupted nexus",
    short: "The boss map in a corrupted region. Clear it for bonus currency and Doryani points.",
    definition:
      "The boss map at the heart of a corrupted region. Clearing it cleanses the region (bonus currency, Fracturing Orbs) and gives Doryani points.",
    seeStepId: "step-doryani-revival",
  },
  {
    id: "g-anomaly",
    matches: ["Anomaly map"],
    term: "Anomaly map",
    short: "Jado's special maps. Take the Lineage Support nodes before running them.",
    definition:
      "Jado's special maps (e.g. Jade Isles). Take the Lineage Support drop nodes before running them.",
    seeStepId: "step-chain-jado",
  },
  {
    id: "g-barya",
    matches: ["Djinn Barya", "Barya"],
    term: "Djinn Barya",
    short: "The key for the Ascendancy trial. Higher level Barya, more trials.",
    definition:
      "The key for the Trial of the Sekhemas (Ascendancy points). Its level and trial count come from where it dropped; the lowest 4-trial Barya is level 75.",
    seeStepId: "step-level85-ascendancy",
  },
  {
    id: "g-honour",
    matches: ["Honour", "Honor"],
    term: "Honour",
    short: "Your second health bar in the Ascendancy trial. Hit zero and you fail.",
    definition:
      "The Trial of the Sekhemas' second health bar — run out and the trial fails. Relics with Honour Resistance (aim for 75%) protect it.",
    seeStepId: "step-precursor-tower",
  },
  {
    id: "g-monster-effectiveness",
    term: "Monster Effectiveness",
    short: "Tougher monsters, more drops. Take it if your build can handle it.",
    definition:
      "Makes monsters tougher and scales every non-guaranteed drop — currency, items, Waystones. Worth taking unless your build can't handle the jump.",
    seeStepId: "step-sustain-cluster",
  },
  {
    id: "g-biome",
    term: "Biome",
    short: "A map's terrain type. Biome passives buff maps of that type.",
    definition:
      "Each map's terrain type (Grass, Forest, Mountain, Desert, Swamp, Water). Biome passives buff maps of that type; city maps grant a choice of two.",
  },
  {
    id: "g-deliriousness",
    matches: ["Deliriousness", "Grand Mirror"],
    term: "Deliriousness / Grand Mirror",
    short: "Delirium fog progress on a map. At 100% it counts toward the Simulacrum.",
    definition:
      "Delirium fog raises a map's Deliriousness, and at 100% the map counts toward the Simulacrum. A Grand Mirror (kill the boss and its mirrored copy) spreads fog to 10 nearby maps.",
    seeStepId: "step-chain-delirium",
  },
  {
    id: "g-juice",
    matches: ["juicing", "juiced", "juice"],
    term: "Juice / juicing",
    short: "Stacking mods and tablets for more loot. Wait until your Atlas is unlocked.",
    definition:
      "Stacking Waystone mods, tablets and Atlas passives to make a map more rewarding. Pointless before your Atlas is unlocked — boss-rush until then.",
    seeStepId: "step-juiced-loop",
  },
  {
    id: "g-revive",
    matches: ["revive"],
    term: "Revives / portals",
    short: "You get 6 portals per map; each Waystone mod removes one.",
    definition:
      "Each map starts with 6 portals; every Waystone modifier removes one. Dying to the map boss resets it to full life and empties the rest of the map.",
  },
  // Campaign terms (stage 2). General game vocabulary, no 1.0 numbers.
  {
    id: "g-spirit",
    matches: [],
    term: "Spirit",
    short: "A resource that keeps permanent buffs and minions active.",
    definition: "A resource you earn from the campaign and gear. Permanent skills such as auras and minions reserve it, and you can't run more than your Spirit allows.",
  },
  {
    id: "g-support-gem",
    matches: ["Support gem"],
    term: "Support gem",
    short: "A gem placed in a skill's socket to modify that skill.",
    definition: "Socketed into a skill gem to change how it works, such as adding damage or extra projectiles. It does nothing on its own.",
  },
  {
    id: "g-uncut-gem",
    matches: ["Uncut gem"],
    term: "Uncut gem",
    short: "A gem found as loot that you cut into a real skill or support gem.",
    definition: "Skill and support gems drop uncut. You choose what to cut it into, up to a level set by the uncut gem.",
  },
  {
    id: "g-resistance-cap",
    matches: ["Resistance cap", "resistance cap", "capped resistances"],
    term: "Resistance cap",
    short: "The most resistance that counts. Reach it before bosses.",
    definition: "Each element has a maximum resistance. Reach it so elemental hits hurt less; anything above the cap is wasted unless you also raise the cap.",
  },
  {
    id: "g-loot-filter",
    matches: ["Loot filter"],
    term: "Loot filter",
    short: "A file that hides junk drops and highlights good ones.",
    definition: "A filter imported in the game's options. It controls which dropped items are shown, coloured or given a sound, so you can read the ground at a glance.",
  },
  {
    id: "g-atlas",
    matches: [],
    term: "Atlas",
    short: "The endgame map you travel across, with its own passive points.",
    definition: "The map of endgame areas you unlock after the campaign. It has its own passive tree, separate from your character's.",
  },
  {
    id: "g-ascendancy",
    matches: ["Ascendancy", "Ascendancies"],
    term: "Ascendancy",
    short: "A class specialisation you unlock through trials.",
    definition: "A second tier of passives specific to your class, unlocked by completing trials during the campaign and later.",
  },
  {
    id: "g-charm",
    matches: ["Charm"],
    term: "Charm",
    short: "A belt item that fires a short effect when its condition is met. Up to 6 slots in 1.0.",
    definition:
      "Charms slot into your belt and fire a defensive or utility effect when a condition triggers, then recharge. 1.0 raised the limit from 3 to 6 slots. Your belt gives some and the Act 2 Ancient Vows reward adds 1. Hunter's Talisman, Rune of Liberation and Idol of Maxarius are also said to add 1 each (unverified: one guide only).",
  },
];

/** The core terms, then the current league's terms (empty once the league rows are off; see `data/leagueQuests.ts`). */
export const glossary: GlossaryTerm[] = [...coreGlossary, ...leagueGlossary()];
