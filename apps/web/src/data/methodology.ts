/**
 * The About the data page's sections (route `/methodology`), in index and DOM order. `summary` is the
 * search-result subtitle; the page body carries the full text and its sources.
 */
interface MethodologySection {
  id: string
  label: string
  title: string
  summary: string
}

export const METHODOLOGY_SECTIONS: MethodologySection[] = [
  {
    id: 'data-contract',
    label: 'Data',
    title: 'What the site runs on',
    summary: 'The checked game patch, the game data snapshot, the Path of Building engine version and each page’s review state.',
  },
  {
    id: 'character',
    label: 'Character',
    title: 'How Character reads a code',
    summary: 'What is read from your Path of Building code, what the browser engine calculates and what the reproduction check compares.',
  },
  {
    id: 'grade',
    label: 'Grade',
    title: 'How the grade is formed',
    summary: 'Defence is graded; damage stays ungraded while no ladder sample is available, so the grade shows as a range.',
  },
  {
    id: 'largest-hit',
    label: 'Largest hit',
    title: 'Largest hit',
    summary: 'Survivability is led by the smallest hit that kills, read per damage type from the code.',
  },
  {
    id: 'ehp',
    label: 'EHP',
    title: 'Why EHP overstates safety',
    summary: 'Effective health pool is an average; it is reported but never led with.',
  },
  {
    id: 'findings-ranking',
    label: 'Findings',
    title: 'How findings are ranked',
    summary: 'Ranked by gain per unit of cost, so a free fix outranks an equal one that costs currency.',
  },
  {
    id: 'labels',
    label: 'Labels',
    title: 'Where a number came from',
    summary: 'Observed, PoB calc, estimate, derived, nominal and unknown labels, and how two sources are compared.',
  },
  {
    id: 'guides',
    label: 'Guides',
    title: 'How Campaign and Atlas facts are sourced',
    summary: 'Every guide row names its source and patch; unconfirmed rows are labelled and kept out of totals.',
  },
  {
    id: 'pob-config',
    label: 'PoB config',
    title: 'Match poe.ninja’s PoB config',
    summary: 'The Config poe.ninja applies before it computes a build, so a PoB2-app code reads like poe.ninja’s.',
  },
  {
    id: 'not-guessed',
    label: 'Not guessed',
    title: 'What is deliberately not guessed',
    summary: 'No DPS thresholds, and a missing input is reported as missing, never filled in.',
  },
  {
    id: 'archive',
    label: 'Archive',
    title: 'Archive: 0.5.5 rules',
    summary: 'The ladder damage grade and the 0.5.5 farm planner weights, kept for reference while they are not in use.',
  },
]
