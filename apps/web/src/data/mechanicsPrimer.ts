import type { PrimerFact, SourceRef, TierBreakpoint } from "@/lib/types";
import { guides10Source, research10Source, video05Source } from "./sourceMeta";

/** "Before your first map" facts — the rules the endgame never explains. */
export const primerFacts: PrimerFact[] = [
  {
    id: "primer-tiers",
    topic: "Tiers and area level",
    short: "Each tier makes the map harder and the loot better.",
    detail:
      "T1 is area level 65 and each tier adds 1, up to T16 at 80. T16 only comes from Vaal-corrupting a T15, which can also drop it to T14.",
    source: research10Source("Overgear's 1.0 endgame guide (Dec 18) for the area levels; the Vaal Orb rule from the research."),
  },
  {
    id: "primer-mods",
    topic: "Waystone modifiers",
    short: "Waystone mods make the map harder and cost you a revive each. Add only what you can handle.",
    detail:
      "Mods only make the map harder; the Waystone's built-in stat is what raises rewards. Each mod also removes one of your 6 revives, so a 6-mod map has none left.",
    source: research10Source("ConquestCapped (Dec 12) and EZG (Dec 24) 1.0 endgame guides; revive count from the research."),
  },
  {
    id: "primer-boss-death",
    topic: "Dying to the map boss",
    short: "Die to the boss and the rest of the map is gone. Do side content first.",
    detail:
      "The boss resets to full life and the rest of the map empties. Do side objectives before the boss.",
    source: video05Source(["yHLuC_pnFco@06:56"], { verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    id: "primer-tablet-slots",
    topic: "Tablet slots",
    short: "More Waystone mods means more tablet slots: magic holds 1, rare 2, six mods 3.",
    detail:
      "A magic Waystone holds 1 tablet. A rare with 3+ mods (Alchemy, or Transmute + Augment + Regal) holds 2, and six mods (Alchemy + 2 Exalts) holds 3.",
    source: research10Source("Slot counts from the research; EZG's 1.0 endgame guide (Dec 24) confirms that slots depend on the Waystone and its modifiers."),
  },
  {
    id: "primer-tablet-mods",
    topic: "Tablet modifier cap",
    short: "Tablets get more mods as you beat the Arbiters. Every tablet mod is pure upside.",
    detail:
      "Tablets start with 2 mods, rise to 3 after Arbiter of Ash and to 4 with Divine Power, an Atlas passive you can reach after Arbiter of Divinity. Every tablet mod is a pure bonus, unlike Waystone mods.",
    source: research10Source("Mod caps from the research; Divine Power (+1 Maximum Modifier) from the 1.0.1 Atlas tree data."),
  },
  {
    id: "primer-powerful-boss",
    topic: "Climbing tiers",
    short: "To climb tiers, kill Powerful Map Bosses or use the 3-for-1 bench.",
    detail:
      "Only a Powerful Map Boss drops a Waystone one tier higher, and the 3-for-1 Forgemaster's Bench is the only other way up. Doryani sells Waystones one tier below your highest completed map.",
    source: guides10Source("ConquestCapped (Dec 12), Overgear (Dec 18) and EZG (Dec 24) 1.0 endgame guides."),
  },
  {
    id: "primer-atlas-points",
    topic: "Where Atlas points come from",
    short: "The 75 core Atlas points come from icon Fortress maps, Fortress quests and Arbiter kills.",
    detail:
      "In 1.0 the core Atlas tree takes 75 points, earned from Fortress maps marked with an icon, Fortress quest rewards and every Arbiter kill (repeat kills pay since 1.0.0b Hotfix 2), and no boss kill unlocks them all at once. Each league mechanic has its own tree and points; a league pinnacle kill gives 3, except Expedition's.",
    source: guides10Source(
      "poe-vault 1.0 Atlas guide, TheClick (Dec 11), pathofexile2guides.wiki (Dec 13) and the poe2k 1.0 patch notes copy (Dec 11) agree."
    ),
  },
];

export const tierBreakpoints: TierBreakpoint[] = [
  {
    tier: "T1",
    areaLevel: "65",
    unlocks: "30% movement speed boots, +2 minion helmets",
    purpose: "Leave the campaign with basic structural items",
    source: video05Source(["jOU2zNgLxJ0@08:22"], {
      asOfPatch: "1.0",
      note: "Item levels from Path of Building's modifier data (PoB2 fe64d19), read 2026-12-23.",
    }),
  },
  {
    tier: "T6–T7",
    areaLevel: "70–71",
    unlocks: "36–40% single-resistance rolls (item level 71)",
    purpose: "Fix your resistance caps before the Enigma Chambers",
    source: video05Source(["jOU2zNgLxJ0@08:22"], {
      asOfPatch: "1.0",
      note: "Item levels from Path of Building's modifier data (PoB2 fe64d19), read 2026-12-23.",
    }),
  },
  {
    tier: "T11",
    areaLevel: "75",
    unlocks:
      "T1 flat damage (rings/gloves), T1–2 life, T2 resistances/defences, +3 amulets, T2 weapon physical, level-18 gems",
    purpose: "The gearing checkpoint — best power per risk; park here until geared",
    source: video05Source(["VSeDfybR3Cc@09:07", "VSeDfybR3Cc@10:07"], { verified: "unverified", note: "Hidden: no 1.0 source found when the guide rows were re-checked on 2026-12-27." }),
  },
  {
    tier: "T15",
    areaLevel: "79",
    unlocks: "Few new affix tiers. 35% movement speed needs item level 82, above the map's area level of 79",
    purpose: "Push only once T11 gear is done and T15 clears at a decent pace",
    source: video05Source(["jOU2zNgLxJ0@08:22", "VSeDfybR3Cc@10:07"], {
      asOfPatch: "1.0",
      note: "Item levels from Path of Building's modifier data (PoB2 fe64d19), read 2026-12-23.",
    }),
  },
];

/**
 * A 1.0 rule change checked against dated 1.0 patch-note write-ups (Dec 10–11, 2026). `note` names the
 * pages that agree; a row is only `confirmed` when two or more of them state the same number.
 */
function oneZeroSource(note: string, overrides: Partial<SourceRef> = {}): SourceRef {
  return { sourceDoc: "guides-1.0", asOfPatch: "1.0", verified: "confirmed", note, ...overrides };
}

const PATCH_PAGES = "ConquestCapped 1.0 patch notes (Dec 11), KeenGamer 1.0 patch notes (Dec 10), poe-vault";

/** "What changed in 1.0": combat rules that moved from early access. Numbers only, no formulas. */
export const oneZeroChanges: PrimerFact[] = [
  {
    id: "one-zero-poison",
    topic: "Poison",
    short: "Poison lasts 4 seconds, up from 2.",
    detail: "Poison's base duration doubled from 2 to 4 seconds.",
    source: oneZeroSource(PATCH_PAGES),
  },
  {
    id: "one-zero-bleed",
    topic: "Bleeding",
    short: "Bleeding hits twice as hard and lasts 8 seconds on monsters.",
    detail:
      "Bleeding deals 30% of the hit's physical damage per second (was 15%) and lasts 8 seconds on monsters (was 5). Bleeding on players and minions keeps its old duration.",
    source: oneZeroSource(PATCH_PAGES),
  },
  {
    id: "one-zero-ignite",
    topic: "Ignite",
    short: "Ignite lasts 5 seconds, up from 4.",
    detail: "Ignite's base duration rose from 4 to 5 seconds.",
    source: oneZeroSource(PATCH_PAGES),
  },
  {
    id: "one-zero-exposure",
    topic: "Exposure",
    short: "Exposure lowers elemental resistance by 30%, up from 20%.",
    detail: "Exposure's default elemental resistance reduction is now -30% (was -20%).",
    source: oneZeroSource(PATCH_PAGES),
  },
  {
    id: "one-zero-impale",
    topic: "Impale",
    short: "Impale now caps at 20 stacks, down from 60.",
    detail: "The default Impale limit dropped from 60 stacks to 20.",
    source: oneZeroSource(PATCH_PAGES),
  },
  {
    id: "one-zero-arcane-surge",
    topic: "Arcane Surge",
    short: "Arcane Surge lasts 8 seconds, up from 4.",
    detail: "The Arcane Surge buff now lasts 8 seconds (was 4).",
    source: oneZeroSource(PATCH_PAGES),
  },
  {
    id: "one-zero-critical-weakness",
    topic: "Critical Weakness",
    short: "Critical Weakness holds 10 stacks for 8 seconds and adds to total crit chance.",
    detail:
      "Critical Weakness stacks up to 10 times (was 20) and lasts 8 seconds (was 4). Each stack now adds to total critical hit chance instead of base chance.",
    source: oneZeroSource(PATCH_PAGES, {
      note: `${PATCH_PAGES}. The stack cap and duration are in all three; "adds to total crit chance" is from ConquestCapped and the Conquerors guide only.`,
    }),
  },
  {
    id: "one-zero-spell-levels",
    topic: "Spell skill levels on caster weapons",
    short: "+Spell level mods are prefixes now, with lower caps: staff +4, wand +3, focus +1.",
    detail:
      "+Level to spell skills moved from suffixes to prefixes. Caps for all spell skills: staff +4 (was +6), wand +3 (was +4), focus +1 (was +2). Caps for one spell type: staff +5 (was +7), wand +4 (was +5).",
    source: oneZeroSource(
      "ConquestCapped 1.0 patch notes (Dec 11) and KeenGamer 1.0 patch notes (Dec 10). The one-spell-type caps and the old focus value are from KeenGamer and the Conquerors guide only."
    ),
  },
  {
    id: "one-zero-charm-slots",
    topic: "Charm slots",
    short: "You can have up to 6 Charm slots, up from 3.",
    detail:
      "The Charm slot limit doubled from 3 to 6. Your belt and the Act 2 Ancient Vows reward give slots; see Charm in the glossary for the other sources.",
    source: oneZeroSource(PATCH_PAGES),
  },
];
