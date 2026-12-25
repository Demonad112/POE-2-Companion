import type { Metadata } from "next";
import { pageMeta } from "@/lib/pageMeta";
import { START_PUBLIC } from "@/lib/pageAvailability";
import { PageHeader } from "@/components/layout/PageHeader";
import { SourceFlag } from "@/components/shared/SourceFlag";
import { GoToActButton } from "@/components/start/GoToActButton";
import { START_CLASSES } from "@/data/startClasses";
import Link from "next/link";
import { StagePicker } from "@/components/start/StagePicker";
import { Detail, DetailToggle } from "@/components/shared/Detail";
import type { DetailText } from "@/lib/detailMode";

export const metadata: Metadata = {
  ...pageMeta("Start here", "New to Path of Exile 2? Pick a class and a starter guide, set up a loot filter, then start Act 1."),
  ...(START_PUBLIC ? {} : { robots: { index: false } }),
};

/** Reference rows for Basic/Pro copy (DESIGN.md "Basic and Pro copy"). */
const CLASS_INTRO: DetailText = {
  basic: "Pick the class that looks most fun. Each one can play several ways, so you can't go badly wrong.",
  pro: "Your class sets where you start on the shared passive tree and which ascendancies you can pick later. The 1.0 starter line on each card is a rough league-start rank by ascendancy, not a power ceiling.",
};

const BUILD_INTRO: DetailText = {
  basic: "Pick a starter guide with steps for the campaign. Follow the setup for your level.",
  pro: "The button filters to creator guides with campaign progression. Change the stage on Builds to compare leveling snapshots and geared endgame examples.",
};

const ACT_INTRO: DetailText = {
  basic: "Start Act 1. The Campaign page keeps your place act by act.",
  pro: "The Campaign page lists every permanent reward in Acts 1 to 6 and saves your ticks in this browser. Permanent rewards like resistances and Spirit are easy to miss, so tick them as you go.",
};

const FILTER_INTRO: DetailText = {
  basic: "A loot filter hides junk drops and highlights what matters. Pick one before Act 1.",
  pro: "A loot filter is a rule list the game applies to every drop: hide, recolour, resize or play a sound. Stricter levels hide more, so loosen it while you are short on gear and tighten it as maps get busier.",
};

const FILTERS: { name: string; href: string; note: DetailText }[] = [
  {
    name: "Follow NeverSink Semi-Strict",
    href: "https://pathofexile2.com/en/item-filter/ER174xSj",
    note: {
      basic: "Sign in with your linked account and select Follow. Restart PoE2 and pick the filter under Options → Game → Item Filter.",
      pro: "Sign in to the PoE2 site with the account you use on Xbox and select Follow. Restart PoE2, then open Options → Game → Item Filter and pick NeverSink. A followed filter gets the author’s updates. Try Semi-Strict first, and move to Strict once you have enough gear.",
    },
  },
  {
    name: "Customize in FilterBlade",
    href: "https://www.filterblade.xyz/?game=Poe2",
    note: {
      basic: "Choose a look, then sync the filter to your linked PoE account. On Xbox, select it under Options → Game → Item Filter.",
      pro: "Open FilterBlade in PoE2 mode and sign in with the linked account. Reload your saved filter or choose a NeverSink strictness and customize it. In Export, use Sync with PoE and choose the uploaded filter under Options → Game → Item Filter on Xbox. Re-sync after a filter update.",
    },
  },
];

const JUMPS = [
  { href: "#s1", label: "Pick a class" },
  { href: "#s2", label: "Starter guide" },
  { href: "#s3", label: "Loot filter" },
  { href: "#s4", label: "Act 1" },
];

export default function StartPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="New to the game"
        title="Start"
        accent="here"
        description="Four steps, about ten minutes. You can change every choice later."
      />

      <nav aria-label="Steps on this page">
        <ol className="grid grid-cols-2 gap-2 min-[981px]:grid-cols-4">
          {JUMPS.map((j, i) => (
            <li key={j.href}>
              <a href={j.href} className="btn btn-quiet w-full justify-start">
                <span className="tabular text-accent">{i + 1}</span> {j.label}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <section aria-labelledby="s1" className="flex flex-col gap-3">
        <h2 id="s1" className="text-2xl text-ink">1. Pick a class</h2>
        <p className="max-w-prose text-sm text-ink-dim"><Detail text={CLASS_INTRO} /></p>
        <ul className="grid grid-cols-1 gap-3 min-[560px]:grid-cols-2 lg:grid-cols-5">
          {START_CLASSES.map((c) => (
            <li key={c.id} className="card flex flex-col gap-1 p-4">
              <span className="font-semibold text-ink">
                {c.name}
                {c.newIn ? <span className="ml-2 border border-[var(--sky,#6fbfff)] px-1.5 py-0.5 text-[length:var(--fs-11)] text-[var(--sky,#6fbfff)] uppercase">New in 1.0</span> : null}
              </span>
              <span className="text-sm text-ink-dim">{c.playStyle ?? "Details after launch. Experiment and see."}</span>
              {c.ascendancies ? (
                <span className="text-sm text-ink-mute">Ascendancies: {c.ascendancies.join(", ")}</span>
              ) : null}
              {c.starterRank ? (
                <span className="text-sm text-ink-mute" data-starter-rank>
                  1.0 starter: {c.starterRank} ({c.ascendancyRanks})
                </span>
              ) : null}
              <span className="mt-auto flex flex-wrap gap-1 empty:hidden" data-class-source>
                <SourceFlag source={c.source} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="s2" className="flex flex-col gap-3">
        <h2 id="s2" className="text-2xl text-ink">2. Pick a starter guide</h2>
        <p className="max-w-prose text-sm text-ink-dim"><Detail text={BUILD_INTRO} /></p>
        <div><Link href="/builds?leaguestart=1" className="btn btn-secondary inline-flex">See starter guides</Link></div>
      </section>

      <section aria-labelledby="s3" className="flex flex-col gap-3">
        <h2 id="s3" className="text-2xl text-ink">3. Set up a loot filter</h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-prose text-sm text-ink-dim" data-detail-ref>
            <Detail text={FILTER_INTRO} />
          </p>
          <DetailToggle />
        </div>
        <ul className="grid grid-cols-1 gap-3 min-[560px]:grid-cols-2">
          {FILTERS.map((f) => (
            <li key={f.name} className="card p-4">
              <a href={f.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline underline-offset-2">{f.name}</a>
              <p className="mt-1 text-sm text-ink-dim"><Detail text={f.note} /></p>
            </li>
          ))}
        </ul>
        <p className="text-sm text-ink-dim">
          <Detail
            basic="The account listing shows when the followed filter was last updated."
            pro={<>The account listing showed Semi-Strict 1.0.2.2026.353.9 on December 19. The separate <a className="text-accent underline" href="https://github.com/NeverSinkDev/NeverSink-Filter-for-PoE2/releases/tag/1.0.1a">GitHub download release 1.0.1a</a> (December 17 UTC) updates the Sanguar names. The Xbox steps still need a console test.</>}
          />
        </p>
      </section>

      <section aria-labelledby="s4" className="flex flex-col gap-3">
        <h2 id="s4" className="text-2xl text-ink">4. Go to Act 1</h2>
        <p className="max-w-prose text-sm text-ink-dim"><Detail text={ACT_INTRO} /></p>
        <div><GoToActButton /></div>
      </section>

      <StagePicker />
    </div>
  );
}
