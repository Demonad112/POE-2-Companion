import type { Metadata } from 'next'
import { pageMeta } from '@/lib/pageMeta'
import type { ReactNode } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { ScrollSpyNav } from '@/components/shared/ScrollSpyNav'
import { AnchorLink } from '@/components/shared/AnchorLink'
import { METHODOLOGY_SECTIONS } from '@/data/methodology'
import { Detail, DetailToggle, ProOnly } from '@/components/shared/Detail'
import { CHECKED_GAME, SHIPPED_RELEASE } from '@/data/dataStatus'
import { DataStatusList } from '@/components/home/DataStatusList'
import { ChangeList } from '@/components/shared/ChangeList'
import { CHANGELOG } from '@/data/changelog'
import { REWARD_COUNT_LABEL } from '@/data/campaign'

export const metadata: Metadata = pageMeta('About the data', 'What data the site runs on, what changed, how the Character page reads a Path of Building code, how guide facts are sourced, and what is never guessed.')

/*
 * Every statement on this page restates code in packages/core/src, apps/web/src
 * or copy the UI already shows. Each block cites its source in a comment.
 * Anything that could not be traced was left out, not paraphrased into
 * existence. Basic is the plain summary; Pro adds the mechanics and caveats
 * (DESIGN.md "Basic and Pro copy").
 */

const TITLE = Object.fromEntries(METHODOLOGY_SECTIONS.map((s) => [s.id, s.title]))

/** How many of the newest changelog entries show outside the fold. */
const LATEST_COUNT = 3

/** Newest first by date; entries on the same date keep their file order. */
const ENTRIES = [...CHANGELOG].sort((a, b) => b.date.localeCompare(a.date))

// Data status first, then the latest changes, then how the numbers work.
const [STATUS_ITEM, ...NUMBER_ITEMS] = METHODOLOGY_SECTIONS
const INDEX = [STATUS_ITEM!, { id: 'latest-changes', label: 'Changes' }, ...NUMBER_ITEMS]

function Section({ id, children }: { id: string; children: ReactNode }) {
  const title = TITLE[id]!
  return (
    <section id={id} className="page-section scroll-mt-16" aria-labelledby={`${id}-title`}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <h2 id={`${id}-title`} className="section-title !mb-0">
          {title}
        </h2>
        <AnchorLink id={id} label={title} />
      </div>
      <div data-surface="data" className="card space-y-3 text-sm leading-relaxed text-ink-dim">{children}</div>
    </section>
  )
}

function Rows({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-4 gap-y-1.5 border-t border-line pt-3 sm:grid-cols-[auto_1fr]">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="font-mono text-xs text-ink">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function AboutTheDataPage() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Data and methods"
        title="About the"
        accent="data"
        description="How current the site’s data is, what changed lately, how the numbers are worked out and what is left unguessed."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose text-sm text-ink-dim">
          Basic gives the short version of each section. Pro adds the mechanics, numbers and caveats.
        </p>
        <DetailToggle />
      </div>

      <div>
        <ScrollSpyNav label="On this page" items={INDEX} />

        <Section id="data-contract">
          {/* data/dataStatus.ts (CHECKED_GAME, SHIPPED_RELEASE, DATA_STATUS), packages/data/generated/version.json,
              pob-calc.lock.json, lib/pobEngineBrowser.ts (engineMatchesData) */}
          <p>
            <Detail
              basic={
                <>
                  The site was last checked against game patch {CHECKED_GAME.patch} (Hotfix {CHECKED_GAME.hotfix}) on{' '}
                  {CHECKED_GAME.checkedOn}. Character tools use a game data snapshot for patch {SHIPPED_RELEASE.artifactPatch}. Each
                  page below says how current it is.
                </>
              }
              pro={
                <>
                  Three dates are tracked apart. The game patch the site was checked against is {CHECKED_GAME.patch} Hotfix{' '}
                  {CHECKED_GAME.hotfix} ({CHECKED_GAME.checkedOn}). The game data (passive tree, items, mods, gems, monster
                  tables) was extracted on {SHIPPED_RELEASE.extractedOn} from Path of Building 2 {SHIPPED_RELEASE.pobVersion}{' '}
                  for patch {SHIPPED_RELEASE.artifactPatch}. The browser engine is release {SHIPPED_RELEASE.engineTag}. A
                  hotfix can change rules before the data or the engine is regenerated, and the engine only runs while its
                  Path of Building commit equals the data’s.
                </>
              }
            />
          </p>
          <div className="border-t border-line pt-3">
            <DataStatusList />
          </div>
          <ProOnly>
            <p>
              Current means checked against the game patch above. Partial means something you would use there is still
              missing.
            </p>
          </ProOnly>
        </Section>

        <section id="latest-changes" className="page-section scroll-mt-16" aria-labelledby="latest-changes-title">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <h2 id="latest-changes-title" className="section-title !mb-0">
              Latest changes
            </h2>
            <AnchorLink id="latest-changes" label="Latest changes" />
          </div>
          <ChangeList entries={ENTRIES.slice(0, LATEST_COUNT)} all={ENTRIES} label="Latest changes, newest first" />
        </section>

        <Section id="character">
          {/* lib/proxy.ts (NINJA_IMPORT_BLOCKED), packages/core/src/pob/to-model.ts, packages/core/src/pob/engine.ts
              (applyPobEngine, engineAgreement), lib/pobEngineBrowser.ts (browserEngineSuitable, engineMatchesData),
              lib/usePobEngine.ts (unsupportedTree), STATE.md PR 5 (estimate coverage) */}
          <p>
            <Detail
              basic={
                <>
                  Paste a Path of Building code. The figures the code already stores are shown as they are. Anything it
                  doesn’t store is calculated by Path of Building itself, in your browser, and labelled so you can tell the
                  two apart.
                </>
              }
              pro={
                <>
                  A pasted code is the source of truth. It stores Path of Building’s own results for the main skill group:
                  maximum hit taken per damage type, resistances, life, energy shield, effective health pool and the main
                  skill’s damage. Those are read as given. Build-site links (pobb.in, Maxroll, poe2db, Pastebin, Rentry) load
                  the same code through this site’s proxy. Importing from a poe.ninja profile URL has been off since
                  poe.ninja blocked it on 2026-11-18.
                </>
              }
            />
          </p>
          <ProOnly>
            <Rows
              rows={[
                ['Read', 'Every figure the code carries is kept as read, never recalculated.'],
                ['Calculated', `Path of Building ${SHIPPED_RELEASE.pobVersion}, compiled to WebAssembly, runs in your browser and adds what the code lacks: damage for the other enabled skill groups and each skill’s damage-type split.`],
                ['Estimated', 'Where neither source has a figure, a simple formula here gives an estimate, labelled as one.'],
              ]}
            />
            <p>
              <strong className="text-ink">Reproduction check:</strong> the engine recalculates the code and compares its
              result with each figure the code saved. A figure agrees when the two are within 0.5 or 0.5 %. The page
              shows how many agreed and the five widest gaps. The main skill’s damage split is only added when the engine
              reproduces the code’s total DPS.
            </p>
            <p>
              <strong className="text-ink">Line-by-line check:</strong> a separate check adds up the code’s item, passive,
              quest and base lines and compares the sum with Path of Building’s total for each stat (Advanced →
              Cross-validation). A gap over 5 % is major and is named under the banner. Totals and grades still use Path of
              Building’s figures; only the per-item split of those stats may be off.
            </p>
            <p>
              <strong className="text-ink">Resistance over the cap:</strong> measured against the cap the code pins (an
              over-cap amount means the value is the cap; otherwise the 75 % default, labelled nominal). Only the points
              over the cap count as waste, each counted once across items. A line is offered for replacement only when all
              of it is over the cap; a line that is partly holding the cap is kept.
            </p>
            <p>
              <strong className="text-ink">When the engine doesn’t run:</strong> when the code was made for a different
              passive tree than the one shipped, when the engine and the data come from different Path of Building
              versions, or on devices likely to be short of memory (under 4 GB reported, iPhone and iPad). On phones it
              waits until you tap “Calculate every skill”. It downloads about 3.8 MB once, and takes about 20 seconds per skill group. Without it you still get every figure the
              code stores.
            </p>
            <p>
              <strong className="text-ink">Known limits:</strong> the site’s own damage estimate doesn’t cover spells,
              traps or granted skills yet, and shield-armour damage and Resolute Technique are not modelled. Those figures
              come only from the code or the engine.
            </p>
          </ProOnly>
        </Section>

        <Section id="grade">
          {/* packages/core/src/score/index.ts (assessBuild), packages/core/src/thresholds.ts, lib/useLadder.ts */}
          <p>
            <Detail
              basic={
                <>
                  Defence is graded. Damage isn’t right now, because the ladder figures it would be compared with can’t be
                  read, so the grade shows as a range such as <span className="font-mono text-ink">D–B</span>.
                </>
              }
              pro={
                <>
                  The grade has two equal halves, defence and damage, each worth up to 0.5. Damage is only ever compared with
                  builds seen on the ladder, and that sample came from poe.ninja, which is blocked. With no sample the damage
                  half is left unscored, so the score runs from the defence half to the defence half plus 0.5 and shows as a
                  range such as <span className="font-mono text-ink">D–B</span>. Guessing would invent a score, and a single
                  figure at the floor would punish the build for missing data.
                </>
              }
            />
          </p>
          <ProOnly>
            <p>
              Keystones are applied first because they can change a verdict: a Chaos Inoculation build is not “short on
              chaos resistance”. Chaos Inoculation, Eldritch Battery, Mind Over Matter, Iron Reflexes, Resolute Technique,
              Avatar of Fire and Necromantic Talisman change the reading; Blood Magic, Eternal Youth, Zealot’s Oath,
              Glancing Blows, Hollow Palm Technique, Blackflame Covenant and a few others add a note.
            </p>
            <p>The defensive half adds up:</p>
            <Rows
              rows={[
                ['0.30', 'Your lowest maximum hit across the five damage types: nothing at 2,000 or less, full at 6,000 or more, linear between.'],
                ['0.15', 'Each elemental resistance on damage taken, (1 − cap) ÷ (1 − resistance), against the character’s own maximum as the code reports it. Two points short scores most of its share.'],
                ['0.05', 'Chaos resistance the same way, toward its cap. Chaos Inoculation or chaos immunity earns it outright.'],
              ]}
            />
            <Rows
              rows={[
                ['A', '0.75 and above'],
                ['B', '0.50 to 0.75'],
                ['C', '0.30 to 0.50'],
                ['D', 'below 0.30'],
              ]}
            />
            <p>
              When the code reports no maximum hit, the range widens by the 0.30 that survivability is worth. The
              maximum-hit and resistance scales are this project’s judgement, not game constants. Your pool (life + energy
              shield, plus mana under Mind Over Matter) is shown but not graded. How damage was graded against the ladder
              is kept in the <a href="#archive" className="text-accent underline underline-offset-2">archive</a>.
            </p>
          </ProOnly>
        </Section>

        <Section id="largest-hit">
          {/* packages/core/src/defense/index.ts (analyzeDefense), packages/core/src/pob/to-model.ts (*MaximumHitTaken),
              packages/core/src/thresholds.ts (WEAK_HIT_RATIO), packages/core/src/defense/implied.ts, packages/core/src/defense/whatif.ts */}
          <p>
            <Detail
              basic="Survival is led by the smallest hit that kills you. Any damage type far below your best is named as a weak spot."
              pro="Survival is led by the smallest hit that kills you. The code stores Path of Building’s biggest survivable hit for each damage type, and the lowest one is the headline. Any type below 40 % of your best maximum hit is named as a weak spot. That compares your types with each other; the data has no enemy hit sizes, so it is not a one-shot claim."
            />
          </p>
          <ProOnly>
            <p>
              For a hit mitigated only by resistance, the largest survivable hit is{' '}
              <span className="font-mono text-ink">pool / (1 − resistance)</span>. The app uses this in two labelled places:
              to show the resistance the maximum hits imply, when the physical maximum hit equals your life and energy shield
              pool; and in the What-if resistance sliders, which rescale the maximum hit as{' '}
              <span className="font-mono text-ink">maxHit × (1 − effective) / (1 − effective′)</span>, with resistance
              clamped to its cap.
            </p>
          </ProOnly>
        </Section>

        <Section id="ehp">
          {/* packages/core/src/defense/index.ts (header and DefenseSummary.effectiveHealthPool),
              components/DefensePanel.tsx (EHP line), components/character/CharacterVerdict.tsx (ratio) */}
          <p>
            <Detail
              basic="Effective health pool is an average. It is shown, but the smallest killing hit matters more."
              pro="Effective health pool is Path of Building’s averaged pool, read from the code. It is reported, and drawn on the maximum-hit chart as a dashed line, but never led with. An average hides the damage type you have no answer to: the reference character reads 13,569 EHP, yet a 3,808 chaos hit kills it. When EHP overstates the smallest killing hit by more than 1.5×, the verdict says so."
            />
          </p>
        </Section>

        <Section id="findings-ranking">
          {/* packages/core/src/recommend/rank.ts (costScore, compareRecommendations), packages/core/src/recommend/focus.ts,
              packages/core/src/thresholds.ts (COST_WEIGHT, FOCUS_CATEGORY_WEIGHTS), components/Recommendations.tsx */}
          <p>
            <Detail
              basic="Fixes are ranked by how much they help for what they cost, so a free fix comes before an equal one that costs currency."
              pro="Findings are ranked by score gain for cost, so a free fix beats an equal-sized fix that costs currency. Ties go to the bigger gain in lowest maximum hit, then damage."
            />
          </p>
          <ProOnly>
            <Rows
              rows={[
                ['Free', '0.5'],
                ['Passive', '2'],
                ['Gear', '4'],
                ['Currency', '5'],
              ]}
            />
            <p>
              Gear means owned or swappable; currency means bought or crafted. A cost with an amount multiplies the weight. A
              finding with no measured gain, or an unknown cost, ranks after the rest. Anything that can’t be confirmed is
              listed under “Could not be determined”, and findings a keystone rules out are listed separately.
            </p>
            <p>
              The optional Mapping and Bossing views reorder the same list: Mapping weights damage and efficiency × 1.25 and
              survivability × 0.85; Bossing weights survivability × 1.25, damage × 1.1 and efficiency × 0.85. The default
              view applies no weighting.
            </p>
          </ProOnly>
        </Section>

        <Section id="labels">
          {/* packages/core/src/model/provenance.ts (INFO), packages/core/src/reconcile/index.ts (classify),
              components/shared/SourceFlag.tsx */}
          <p>
            <Detail
              basic="Every figure says where it came from, and one kind is never shown as another."
              pro="Every figure carries one of six labels, and one kind is never shown as another. A missing label means unknown, never observed."
            />
          </p>
          <Rows
            rows={[
              ['Observed', 'Read as given from the code. Not recalculated here.'],
              ['PoB calc', 'Calculated by Path of Building’s own engine from your code, but not stored in the code.'],
              ['≈ est.', 'Estimated here with a simple formula, not Path of Building’s exact figure.'],
              ['Derived', 'Arithmetic done here on observed values.'],
              ['Nominal', 'What the game data grants in isolation, not measured on this build.'],
              ['Unknown', 'The data cannot establish this value.'],
            ]}
          />
          <ProOnly>
            <p>
              When two sources give the same figure, within 0.5 % is a match, within 5 % (or one unit of rounding) is minor,
              and anything larger is major. Resistances and charges are capped, so for them a 1-point difference is major.
            </p>
          </ProOnly>
        </Section>

        <Section id="guides">
          {/* lib/types.ts (SourceRef, Verification), components/shared/SourceFlag.tsx, data/campaign.ts (REWARD_COUNT_LABEL),
              data/atlasPoints.ts, packages/data/sources/atlas-tree-patches.json, STATE.md (Atlas 1.0.0c refresh, B3) */}
          <p>
            <Detail
              basic="Each Campaign and Atlas step names its source and the patch it was checked on. A step that isn’t confirmed isn’t shown. Atlas traps and search strings are the exception."
              pro="Every guide row carries a source, the patch it applies to and a check state, and only confirmed rows are shown. Atlas traps and search strings are the exception: they show even where only one source backs them, so check them in-game."
            />
          </p>
          <ProOnly>
            <Rows
              rows={[
                ['Campaign', `The tracker counts confirmed rewards only (${REWARD_COUNT_LABEL}). Choice bonuses are never added. A reported reward that has not been checked live is shown apart from the total. Act 5 and 6 reward rows link to dated references, kept separate from the ticks.`],
                ['Atlas', 'The passive graph comes from a 1.0 snapshot, with node changes from GGG’s own patch notes applied on top (Desert Adept carries its 1.0.0c effect; Armaments of Evil and On the Wind carry their 1.0.1 options). GGG confirms every Arbiter kill pays Atlas points; the 3-per-kill count shows once two independent guides agree on it.'],
                ['Patch', 'Each row names the patch it was written for. A row older than the checked patch is not rewritten until a source confirms the change.'],
              ]}
            />
          </ProOnly>
        </Section>

        <Section id="pob-config">
          {/* components/ImportBar.tsx links here */}
          <p>
            <Detail
              basic="Use the PoB code from poe.ninja’s character page. It already has the right Config, so its numbers match what poe.ninja showed."
              pro="Best source: the PoB code on poe.ninja’s character page. poe.ninja has already applied the Config below, so its numbers match what poe.ninja showed. From the PoB2 app, set these in Config before Generate, or damage and survival will differ from poe.ninja’s."
            />
          </p>
          <ProOnly>
            <Rows
              rows={[
                ['Boss', 'Arbiter of Ash. One nearby enemy and one nearby rare or unique. Enemy is bleeding, chilled and ignited.'],
                ['Flasks', 'Flasks and charms on. “Disable EHP gain on block/suppress” checked.'],
                ['Charges', 'Power, Frenzy and Endurance at maximum when a skill or item on the build grants them.'],
                ['Buffs', 'Crit Recently on (unless Resolute Technique), Rage at maximum with a Rage source, and each other buff only when its source is on the build.'],
                ['Enemy', 'Impaled, Dazed, Blinded and Withered (10). Exposure, Intimidate and weaknesses only with their source.'],
                ['Been hit', 'Been Hit Recently on, unless your evade chance against the Arbiter is 50% or more.'],
              ]}
            />
            <p>The site reads the code’s own saved Config; it doesn’t change it for you yet.</p>
          </ProOnly>
        </Section>

        <Section id="not-guessed">
          {/* packages/core/src/thresholds.ts (header), packages/core/src/score/index.ts,
              packages/core/src/defense/index.ts (ResistanceState), components/BuildScore.tsx, components/Recommendations.tsx */}
          <p>
            <strong className="text-ink">No DPS thresholds.</strong> Damage is only compared with figures seen on the ladder,
            never made-up targets. Without a sample, as now, the damage half stays unscored.
          </p>
          <p>
            <strong className="text-ink">Missing is not zero.</strong> A value that wasn’t reported is unknown, neither
            credited nor listed as short.
          </p>
          <ProOnly>
            <p>
              <strong className="text-ink">Unconfirmed keystones are not applied.</strong> A keystone that is allocated but
              whose effect is not corroborated is named in the caveats, and its corrections are left out.
            </p>
          </ProOnly>
          <p>Stated rather than guessed: a wrong number is worse than a missing one.</p>
        </Section>

        <Section id="archive">
          {/* packages/core/src/score/index.ts (gradeOffence), packages/core/src/ninja/ladder.ts,
              data/farm/tablets-1.0.json, lib/farm/*, lib/farmAvailability.ts (FARM_PUBLIC) */}
          <p>
            Not in use. The ladder grade stopped when poe.ninja blocked the ladder on 2026-11-18. The farm planner is not part of the site:
            its tablet rules were moved to 1.0.0c on 2026-12-20 and most of its tablet values on 2026-12-22, but its Waystone
            values are still from 0.5.5.
          </p>
          <ProOnly>
            <h3 className="font-semibold text-ink">Damage against the ladder (until 2026-11-18)</h3>
            <p>
              Damage compared your best hitting skill with poe.ninja’s top 100 builds for your league and ascendancy, nearly
              all level 100. It scored 0.50 at the sample’s upper quarter or above, 0.40 from its median up and 0.28 from its
              lower quarter up. Below that it fell in proportion to your DPS ÷ the lower-quarter DPS, down to 0. It placed
              you within that sample, never in the whole ladder.
            </p>
          </ProOnly>
          <h3 id="farm-planner" className="scroll-mt-16 font-semibold text-ink">
            Farm planner (1.0.0c rules, not in use)
          </h3>
          <ProOnly>
            <p>
              The planner scored a map, not a drop. It added what the tablets and Waystone give, weighted each stat for your
              farm, subtracted the danger and reported three figures:
            </p>
            <Rows
              rows={[
                ['Reward', 'Σ (stat total ÷ its max roll × 100 × the preset’s weight for that stat). A stat with no weight in the preset adds nothing.'],
                ['Danger', 'Σ (stat total ÷ its max roll × 100 × the stat’s danger rating). Only stats the data rates as hazards count; shown as Low, Medium or High, or “No danger mods”.'],
                ['Net', 'Reward − Danger × the danger setting: 1.5 for Play safe, 1 for Balanced, 0.5 for Greedy.'],
              ]}
            />
            <p>
              Dividing by the max roll keeps big-number stats from outweighing small ones; a full roll counts 100. Weights and
              danger ratings (0 to 3 per defence layer) came from a fact-check of patch 0.5.5 and are relative judgements.
              1.0 rules (checked 2026-12-20): tablets go in the Map Device, and the Waystone’s modifier count opens 1 to 3
              slots (0–2 mods: 1, 3–5: 2, 6+: 3). A City map takes a 4th with History of the Precursors, at 25% less tablet
              effect. Tablet values were read on poe2db on 2026-12-22, and the Remnant chance on 1.0.0 game data on
              2026-12-27; six 0.5.5 tablet mods that 1.0 dropped are gone. Waystone danger mods carry their 1.0 tiers
              (checked 2026-12-28); the Waystone reward mods and Inaction are still 0.5.5 rolls. Spawn weights aren’t
              available, so roll odds aren’t modelled, and
              the danger scale was never calibrated against run logs.
            </p>
            <p>
              Until 2026-12-20 the planner used 0.5.5 rules: tablets sat in Precursor Towers and reached maps in range, up to
              3 per map (4 with overlapping towers or a City map with Industrial Improvements), with 35% Gateway and Monolith
              tablet-effect nodes and a 38% City Biome node. None of those apply in 1.0.
            </p>
          </ProOnly>
        </Section>

        <details id="older-changes" className="page-section scroll-mt-16">
          <summary className="section-title !mb-0 cursor-pointer">Older changes</summary>
          <div className="mt-5">
            <ChangeList entries={ENTRIES.slice(LATEST_COUNT)} all={ENTRIES} label="Older changes, newest first" />
          </div>
        </details>
      </div>
    </div>
  )
}
