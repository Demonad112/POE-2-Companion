import type { DetailText } from "@/lib/detailMode";

/**
 * What changed, newest first. Community-derived data drifts, so each entry
 * says what was regenerated and — just as important — what was not checked
 * against the current patch.
 */
export interface ChangelogEntry {
  /** Game patch the entry applies to, or the app release it shipped under. */
  patch: string
  date: string
  items: { kind: 'data' | 'app' | 'caveat' | 'game'; text: string | DetailText; source?: { label: string; href: string } }[]
}

/** Reader-facing name of each item kind. */
export const KIND_LABEL = { data: 'Data', app: 'App', caveat: 'Unverified', game: 'Game' } as const

export const CHANGELOG: ChangelogEntry[] = [
  {
    patch: '1.0.1',
    date: '2026-12-31',
    items: [
      {
        kind: 'data',
        text: 'The game data and the browser calculator now run Path of Building 0.28.1.',
        source: { label: 'Data version file', href: 'https://github.com/Demonad112/POE-2-Companion/blob/main/packages/data/generated/version.json' },
      },
      {
        kind: 'app',
        text: {
          basic: 'Calculator fixes: Charged Staff adds its damage again, and Thunderstorm and Fortifying Cry show correct figures.',
          pro: 'PoB 0.28.1 fixes three figures: Charged Staff adds its Lightning damage to quarterstaff attacks again, Thunderstorm’s DPS no longer reads 1000 times too low, and Fortifying Cry shows its cooldown and area again.',
        },
      },
    ],
  },
  {
    patch: '1.0.1',
    date: '2026-12-27',
    items: [
      {
        kind: 'game',
        text: {
          basic: 'The guide is now checked against patch 1.0.1 and its five hotfixes. The Atlas map shows the new Armaments of Evil and On the Wind options.',
          pro: 'The guide is now checked against GGG’s 1.0.1 notes and Hotfixes 1 to 5. The Atlas map shows Armaments of Evil’s three choices and On the Wind’s new bramble option. Secrets of the Ancients keeps its 1.0 text, because Hotfix 5 turned its new effect off for now.',
        },
        source: { label: 'GGG’s 1.0.1 patch notes', href: 'https://pathofexile2.com/community/post/24252' },
      },
      {
        kind: 'app',
        text: 'Farming strategies are back: ten ways to farm the endgame, ranked from 1.0 tier lists. Find them under Farm.',
      },
      {
        kind: 'app',
        text: 'Acts 5 and 6 on Campaign now open on their reward cards, like the other acts. The zone-by-zone route is folded under them, and progress counts rewards only. Your ticks are kept.',
      },
    ],
  },
  {
    patch: '1.0.1',
    date: '2026-12-26',
    items: [
      {
        kind: 'app',
        text: 'What’s new and Methodology are now one page, About the data: how current the data is, the latest changes, how the numbers work, then older changes.',
      },
    ],
  },
  {
    patch: '1.0.1',
    date: '2026-12-25',
    items: [
      {
        kind: 'data',
        text: {
          basic: 'The passive tree, gems, items and damage figures now follow patch 1.0.1.',
          pro: 'The snapshot was extracted on December 24 from PoB2 0.28.0. Shaper of Winter left Stormweaver, 25 item bases are new, and Pure Brutality’s 30% more Physical counts again.',
        },
        source: { label: 'Data version file', href: 'https://github.com/Demonad112/POE-2-Companion/blob/main/packages/data/generated/version.json' },
      },
      {
        kind: 'data',
        text: 'The browser calculator now runs Path of Building 0.28.0, the same version as the game data.',
      },
      {
        kind: 'caveat',
        text: 'Path of Building 0.28.0 has a bug: Charged Staff adds no damage to quarterstaff attacks, so the calculator reads low for Monks who use it.',
      },
    ],
  },
  {
    patch: '1.0.1',
    date: '2026-12-24',
    items: [
      {
        kind: 'game',
        text: 'Checklist: a new panel lists what patch 1.0.1 changed in the endgame. Armaments of Evil is off the Atlas trap list.',
      },
      {
        kind: 'game',
        text: {
          basic: 'Checklist: quest Waystone tiers, resistance targets and Ritual tablet advice are corrected for 1.0.',
          pro: 'Checklist: quests need T5, T10 and T15 Waystones (not T6, T11 and T14), the pinnacle target is 75% elemental resistances with no life figure, and your best Ritual tablets go on the last body-part maps. The default targets on Character follow.',
        },
      },
      {
        kind: 'game',
        text: 'Campaign: the Act 2 and Act 3 Blood Basin quests are listed, with their zones.',
      },
      {
        kind: 'caveat',
        text: 'The 1.0.1 list comes from summaries, not GGG’s own notes. The Atlas map is still from 1.0.0.',
      },
    ],
  },
  {
    patch: '1.0.0c',
    date: '2026-12-23',
    items: [
      {
        kind: 'game',
        text: 'Checklist: Essence crafting and Trial of Chaos are back, with figures from 1.0. Several essence values were too high and are corrected.',
      },
      {
        kind: 'game',
        text: 'Atlas: in-game search boxes take 250 characters, not 50. The Ritual notables are listed again, with the right unlock rules.',
      },
    ],
  },
  {
    patch: '1.0.0c',
    date: '2026-12-22',
    items: [
      {
        kind: 'app',
        text: 'Phone fixes: Back closes the menus, cut-off choices and covered search results are readable, and magic items open in the item builder.',
      },
      {
        kind: 'app',
        text: {
          basic: 'Codes saved before PoB 0.27.0 get their quest rewards back in the calculator.',
          pro: 'PoB 0.27.0 moved quest rewards from Config onto the passive tree. Where a code’s own totals count them, they are added back before the engine runs, and one line says so. Where the totals don’t show it either way, the engine isn’t run and only the saved totals show.',
        },
      },
      {
        kind: 'app',
        text: {
          basic: 'On phones, what to do next is near the top of Character, Checklist, Start and Campaign.',
          pro: 'Phones only: Next step follows the grades, and reward totals in Campaign fold to one line. On every screen, Start opens with links to its four steps and Checklist steps come before the planners. Links to a step or cluster land under the header.',
        },
      },
      {
        kind: 'app',
        text: {
          basic: 'On phones, the skill calculator waits for you to tap “Calculate every skill”.',
          pro: 'The Path of Building engine (about 4 MB) no longer downloads by itself on phones. One tap covers both character slots for the visit. Desktop still starts it alone; iPhone and iPad still can’t run it.',
        },
      },
      {
        kind: 'app',
        text: {
          basic: 'Start now lists the right ascendancies for each class. Spirit Walker is under Huntress, not Druid.',
          pro: 'Spirit Walker moved from Druid to Huntress. Warbringer and Amazon are ranked A, Blood Mage is D/C as a starter and B on the ladder, and Abyssal Lich is listed as not ranked.',
        },
      },
      {
        kind: 'app',
        text: {
          basic: 'The Act 6 route in Campaign is confirmed.',
          pro: 'poe2db’s zone pages and ConquestCapped’s 1.0 guide agree on the Act 6 area levels and bosses. Three 1.0 guides agree on the final reward from Doryani, so it is no longer called provisional.',
        },
      },
      {
        kind: 'app',
        text: {
          basic: 'Checklist no longer shows tips from the Forbidden Rites league, which ended on December 11.',
          pro: 'The Forbidden Rites tip and rows are gone, and the boss diagram no longer promises a 0.5.5 unlock. Trial of Chaos separates the rules that 1.0 guides confirm from the 0.5.5 ones that are still unverified.',
        },
      },
    ],
  },
  {
    patch: '1.0.0c',
    date: '2026-12-21',
    items: [
      {
        kind: 'data',
        text: {
          basic: 'Game data and the browser calculator now use Path of Building 0.27.0.',
          pro: 'The snapshot is for base game patch 1.0.0 and was extracted on December 20 from PoB2 0.27.0. The browser calculator runs the same version.',
        },
        source: { label: 'Data version file', href: 'https://github.com/Demonad112/POE-2-Companion/blob/main/packages/data/generated/version.json' },
      },
    ],
  },
  {
    patch: '1.0.0c',
    date: '2026-12-20',
    items: [
      {
        kind: 'game',
        text: {
          basic: 'Patch 1.0.0c brought ten endgame maps back and halved troop Gold costs in endgame.',
          pro: 'GGG re-enabled Cabaret, Cloister, Colony, Domicile, Ghetto, Mausoleum, Mezzanine, Plaza, Septic and Wharf, halved endgame troop Gold costs, added Veteran and Elite troops and a Gold cache after each endgame Conquerors mission, shared full Supplies with the party up to the end of Act 5, and let Unstable Breaches spawn alongside Breach Hives.',
        },
        source: { label: 'GGG 1.0.0c patch notes', href: 'https://pathofexile2.com/community/post/12865' },
      },
      {
        kind: 'app',
        text: {
          basic: 'Progression lists what 1.0.0c changed, and old 0.5.5 lines are now dated.',
          pro: 'Progression has a 1.0.0 → 1.0.0c panel from GGG’s notes. The Reactive Hiveseeding warning and the Supplies tip follow 1.0.0c, and Expedition and Corrupted Nexus notes now say which patch they describe.',
        },
      },
    ],
  },
  {
    patch: '1.0.0c',
    date: '2026-12-20',
    items: [
      {
        kind: 'app',
        text: {
          basic: 'Methodology now explains how the site works on 1.0, in Basic and Pro.',
          pro: 'Methodology covers the data snapshot and engine version, each page’s review state, how a pasted code is read and checked, and how Campaign and Atlas facts are sourced. The ladder grade and the 0.5.5 farm rules moved to a dated archive.',
        },
      },
    ],
  },
  {
    patch: '1.0.0c',
    date: '2026-12-19',
    items: [
      {
        kind: 'game',
        text: {
          basic: 'PoE2 1.0 launched on December 11 with Conquerors of Wraeclast.',
          pro: 'The December 11 full release adds Acts 5 and 6 and opens the Conquerors of Wraeclast league.',
        },
        source: { label: 'GGG release', href: 'https://pathofexile2.com/news/1758' },
      },
      {
        kind: 'data',
        text: {
          basic: 'The site uses the December 14 game data snapshot.',
          pro: 'The snapshot is for base game patch 1.0.0 and was extracted on December 14 from PoB2 0.26.0.',
        },
        source: { label: 'Artifact metadata', href: 'https://github.com/Demonad112/POE-2-Companion/blob/main/packages/data/generated/version.json' },
      },
      {
        kind: 'game',
        text: {
          basic: 'Patch 1.0.0c renamed the three Upgrading Forgemarks. Hotfix 5 adjusted endgame Conquerors battles.',
          pro: 'The 1.0.0c notes rename the upgrading currencies to Sanguar Resin, Thread and Oil. Hotfix 5 changes Civil Contentment boss respawns and sets a minimum enemy army power of 1,800 in endgame.',
        },
        source: { label: 'Patch and hotfix notes', href: 'https://exiledata.com/notes/1.0.0c' },
      },
      {
        kind: 'app',
        text: {
          basic: 'The Campaign shows the new currency names. Start explains both account filter paths.',
          pro: 'Campaign search still recognizes the legacy currency names. The Start guide covers following NeverSink and syncing a customized FilterBlade filter.',
        },
      },
    ],
  },
  {
    patch: '0.5.5',
    date: '2026-12-09',
    items: [
      { kind: 'app', text: 'Launch-week strip with the 1.0 start time in your own time zone.' },
      { kind: 'app', text: '“What works on day one”: one list of what is ready, limited or pending.' },
      { kind: 'app', text: 'A 1.0 character now gets a plain notice instead of a technical tree-version message.' },
      { kind: 'caveat', text: 'Game data is still 0.5.5 until Path of Building 2 supports 1.0; guides are 0.5 reference.' },
    ],
  },
  {
    patch: '0.5.5',
    date: '2026-11-06',
    items: [
      { kind: 'app', text: 'Plainer words: default text is now one or two short sentences; Pro detail keeps the full game detail.' },
      { kind: 'app', text: 'Farm planner: build-aware danger now also counts mana (Mind Over Matter) and leech on gear.' },
      { kind: 'app', text: 'Farm tiles with a saved loadout say whether its Waystone danger fits your imported build.' },
      { kind: 'app', text: 'Atlas page: survivability by waystone tier from your level alone, no import needed.' },
      { kind: 'app', text: 'New look for character bars, the grade stamp, checklist diagrams and Atlas mechanic icons.' },
      { kind: 'caveat', text: 'The “fits your build” comparison is this app’s own rule; danger weights are still uncalibrated.' },
    ],
  },
  {
    patch: '0.5.5',
    date: '2026-10-20',
    items: [
      { kind: 'app', text: 'New look, a compact second-monitor mode and a section index on long pages.' },
      { kind: 'app', text: 'What-if resistance sliders and re-craft toggles on the Character page.' },
    ],
  },
  {
    patch: '0.5.5',
    date: '2026-09-25',
    items: [
      { kind: 'data', text: 'Affix tiers and item bases regenerated for 0.5.5 (Path of Building 2 0.23.1).' },
      { kind: 'data', text: 'Atlas tree data is the 0.5.5 tree; endgame reference covers the 0.5.0 → 0.5.5 changes.' },
      { kind: 'caveat', text: 'The passive tree is the 0.5 tree and has not been verified against 0.5.5.' },
      { kind: 'caveat', text: 'Other generated data dates from 2026-07-28.' },
    ],
  },
]
