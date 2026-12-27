import type { PinnacleBoss } from "@/lib/types";
import { guides10Source, video05Source } from "./sourceMeta";

/** The 1.0 pages behind these rows, all read 2026-12-27. */
const CC = "ConquestCapped's 1.0 pinnacle bosses page (Dec 11)";
const OVERGEAR = "Overgear's 1.0 endgame guide (Dec 18)";
const POINTS = `3 points per league pinnacle from ${CC}, ${OVERGEAR} and EZG's 1.0 endgame guide (Dec 24)`;

export const pinnacleBosses: PinnacleBoss[] = [
  {
    id: "arbiter-of-ash",
    name: "Arbiter of Ash",
    mechanic: "apex",
    fragmentCost: [
      { itemName: "Ancient Crisis Fragment (Citadel / Enigma Chamber)", quantity: 1 },
      { itemName: "Faded Crisis Fragment (Citadel)", quantity: 1 },
      { itemName: "Weathered Crisis Fragment (Citadel / Enigma Chamber)", quantity: 1 },
    ],
    gatingRequirements: [
      "Quest: one fragment is already in place; the two Enigma Chamber bosses drop the others",
      "Repeat fights: all three fragments drop from Citadel bosses, or trade for them",
      "Place the fragments in the Burning Monolith",
    ],
    notes:
      "Quest fight: two phases and unlimited attempts. Below 50% life it turns immune, moves to the centre and heals to full. PoE2DB lists 45% Fire Resistance and -15% Cold Resistance, so cold damage is favoured and fire is penalised. The repeat fight is level 82 with 2 revives. Killing it opens the way to the Arbiter of Divinity.",
    source: guides10Source(
      `ConquestCapped's 1.0 Arbiter of Ash guide (Dec 12), ${CC} and ${OVERGEAR}. Resistances from https://poe2db.tw/us/The_Arbiter_of_Ash.`,
    ),
  },
  {
    id: "arbiter-of-divinity",
    name: "Arbiter of Divinity",
    mechanic: "apex",
    fragmentCost: [
      { itemName: "Origin Cradle (from Matriarch Hall)", quantity: 1 },
      { itemName: "Origin Spark (from Patriarch Hall)", quantity: 1 },
    ],
    gatingRequirements: [
      "Arbiter of Ash killed first",
      "Bring an Origin Spark and an Origin Cradle to the Origin Tower",
      "Each repeat kill needs another Spark and Cradle from the two Halls",
      "Cap elemental resistances at 75%",
    ],
    notes:
      "1.0 removed the old Fortress auto-completion: every kill grants Atlas points (fixed in 1.0.0b Hotfix 2), and the rest of the core points come from Fortress icon maps and quest rewards. Both Halls fail if you die in them. PoE2DB lists 45% Lightning Resistance and -15% Fire Resistance, so lightning builds bring exposure and a curse.",
    source: guides10Source(
      `${CC}, ${OVERGEAR}, EZG (Dec 24) and Kami Labs (Dec 9) 1.0 guides. Resistances from https://poe2db.tw/us/The_Arbiter_of_Divinity.`,
    ),
  },
  {
    id: "xesht",
    name: "Xesht",
    mechanic: "breach",
    fragmentCost: [{ itemName: "Breachlord Sac", quantity: 1 }],
    gatingRequirements: [
      "Take a Breachlord Sac to the Dreamer in the Monastery of the Keepers",
      "It opens the Twisted Domain, where Xesht waits",
    ],
    notes:
      "3 Breach Atlas points per kill. Its unique pool includes The Pandemonius, Xoph's Blood and Hand of Wisdom and Action.",
    source: guides10Source(
      `${CC}, ConquestCapped's Xesht guide (Dec 12) and ${OVERGEAR}. Sac use and drops from https://poe2db.tw/us/Breachlord_Sac and PoE2DB's Xesht page. ${POINTS}.`,
    ),
  },
  {
    id: "kulemak",
    name: "Vessel of Kulemak",
    mechanic: "abyss",
    fragmentCost: [{ itemName: "Kulemak's Invitation", quantity: 1 }],
    gatingRequirements: [
      "Kulemak's Invitation drops from Abyssal bosses",
      "Carry it into the Well of Souls and jump in to fight Kulemak",
    ],
    notes: "3 Abyss Atlas points per kill in 1.0.",
    source: guides10Source(`${CC}; item text from https://poe2db.tw/Kulemaks_Invitation. ${POINTS}.`),
  },
  {
    id: "olroth",
    name: "Olroth and The Aberration",
    mechanic: "expedition",
    fragmentCost: [],
    gatingRequirements: [
      "Logbooks from Expeditions open Grand Expeditions; Olroth comes first",
      "Olroth drops the Shattered Triskelion; reforge it at the Verisium Anvil",
      "That opens The Aberration in the Ruins of Kingsmarch",
    ],
    notes:
      "Expedition keeps its own Atlas point award in 1.0; the 3-point league pinnacle rule doesn't apply. Guides give no number per boss.",
    source: guides10Source(
      `${CC}, ${OVERGEAR} and Kami Labs (Dec 9). Boss and area names from PoE2DB's Expedition and The Aberration pages.`,
    ),
  },
  {
    id: "king-in-the-mists-bodach",
    name: "King in the Mists / The Bodach",
    mechanic: "ritual",
    fragmentCost: [{ itemName: "An Audience with the King (from Tribute)", quantity: 1 }],
    gatingRequirements: [
      "Offer Tribute to the King until he drops An Audience with the King",
      "Use it at the Crux of Nothingness and kill the King in the Mists",
      "Put his head on the effigy in Caer Tarth; 5 Rite map pieces summon The Bodach",
    ],
    notes: "3 Ritual Atlas points per kill. Repeat runs use 5 Call of the Shadows at the effigy instead of the pieces.",
    source: guides10Source(`ConquestCapped's 1.0 Bodach guide (Dec 12), ${CC} and ${OVERGEAR}. ${POINTS}.`),
  },
  {
    id: "tangmazu",
    name: "Tangmazu",
    mechanic: "delirium",
    fragmentCost: [{ itemName: "Raven's Reflection", quantity: 1 }],
    gatingRequirements: [
      "Push a fogged map to 100% Deliriousness, or use 300 Simulacrum Splinters",
      "Clear the Simulacrum's 7 waves for a Raven's Reflection",
      "Place it in the mirror at the Withered Willow and kill Tangmazu",
    ],
    notes:
      "3 Delirium Atlas points per kill. Its pool includes The Raven's Flock (staff) and Veilpiercer (ring).",
    source: guides10Source(
      `ConquestCapped's 1.0 Tangmazu guide (Dec 12) and ${CC}. Area and drops from https://poe2db.tw/us/The_Raven_Trickster. ${POINTS}.`,
    ),
  },
  {
    id: "atziri-vaal-temple",
    name: "Atziri (Vaal Temple)",
    mechanic: "trial",
    fragmentCost: [],
    gatingRequirements: [
      "Run the Vaal city nodes, build a path to the top of the temple and kill the Architect",
      "Connect the Atziri Chambers and the Royal Access Chamber at the same time",
      "6 beacon charges to open the fight (stores up to 60)",
    ],
    notes:
      "Went core in 0.5.0 (Fate of the Vaal); 3 Atlas points for its tree in 1.0 (about 6 in 0.5.5). Temple passives (Offerings to the Queen, Military Reinforcements) work even without running the Temple. Drops Orb of Sacrifice + Vaal currency.",
    source: video05Source(["VSeDfybR3Cc@26:21", "VSeDfybR3Cc@27:21", "yHLuC_pnFco@21:29"], {
      verified: "unverified",
      note: "Hidden: no 1.0 page checked on 2026-12-27 gives the Temple route, beacon charges or Atziri's points.",
    }),
  },
];
