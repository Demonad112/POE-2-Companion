"use client";

import { useMemo, useState } from "react";
import { REPORTED_REWARD_STEPS, REPORTED_REWARD_TOTALS, REWARD_COUNT_LABEL, VERIFIED_REWARD_STEPS, VERIFIED_REWARD_TOTALS, campaignActs, type Element, sumRewards } from "@/data/campaign";
import { Detail } from "@/components/shared/Detail";
import { Gauge } from "@/components/shared/Gauge";
import { ELEMENT_NAME, isRewardStep } from "./rewardLabels";

const ALL_STEPS = campaignActs.flatMap((a) => a.steps);
const REWARD_STEPS = ALL_STEPS.filter(isRewardStep);
const CHOICE_STEPS = ALL_STEPS.filter((s) => s.choice);
/** Choice rows whose later change the guides disagree on and nobody has checked. */
const UNSURE_CHOICES = CHOICE_STEPS.filter((s) => s.choice?.changeable === "unverified");
/** Choice rows an in-game check showed are permanent (the Halls of the Dead tattoos). */
const FIXED_CHOICES = CHOICE_STEPS.filter((s) => s.choice?.changeable === "no");

/** Element colour as a swatch only: fire red on the dark card fails text contrast, so labels stay in ink. */
const ELEMENT_SWATCH: Record<Element, string> = { cold: "bg-cold", lightning: "bg-lightning", fire: "bg-fire" };

function Stat({ label, got, total, unit = "", swatch, id }: { label: string; got: number; total: number; unit?: string; swatch?: string; id: string }) {
  const full = got >= total;
  return (
    <div className="min-w-0 border border-line px-2.5 py-2" data-reward-stat={id} data-complete={full ? "" : undefined}>
      <dt className="flex min-w-0 items-center gap-1.5 text-[length:var(--fs-11)] font-medium text-ink-mute">
        {swatch ? <span className={`size-2 shrink-0 ${swatch}`} aria-hidden="true" /> : null}
        <span className="truncate">{label}</span>
      </dt>
      <dd className="mt-0.5 font-mono text-sm tabular text-ink">
        <span className={full ? "text-accent" : undefined}>
          +{got}
          {unit}
        </span>
        <span className="text-ink-mute">
          {" "}
          / {total}
          {unit}
        </span>
      </dd>
    </div>
  );
}

/**
 * Permanent rewards claimed so far, summed from the ticked confirmed steps: weapon set points, Spirit (of 100), the
 * three resistances, Life, Mana, the Charm Slot and the bench unlocks. Totals come from the data, never typed here.
 * Reported (unconfirmed) rows and choice bonuses are listed apart and never added to a total.
 * Phones show one line, the claimed count, until it is opened, so the act's ticks start on the first screen.
 */
export function RewardTracker({ done }: { done: ReadonlySet<string> }) {
  const [open, setOpen] = useState(false);
  const got = useMemo(() => sumRewards(VERIFIED_REWARD_STEPS.filter((s) => done.has(s.id))), [done]);
  const total = VERIFIED_REWARD_TOTALS;
  const reportedPoints = REPORTED_REWARD_TOTALS.passivePoints;
  const reportedWhere = REPORTED_REWARD_STEPS.map((s) => s.zone ?? s.title).join(", ");
  const claimed = REWARD_STEPS.filter((s) => done.has(s.id)).length;
  const choicesMade = CHOICE_STEPS.filter((s) => done.has(s.id)).length;

  return (
    <section aria-labelledby="reward-tracker-title" className="card flex flex-col p-4 max-[981px]:py-0" data-reward-tracker data-no-lift>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 max-[981px]:hidden">
        <h2 id="reward-tracker-title" className="font-heading text-[length:var(--fs-18)] font-bold text-ink">
          Permanent rewards
        </h2>
        <span className="text-sm text-ink-mute" data-reward-claimed>
          {claimed} of {REWARD_STEPS.length} claimed
        </span>
      </div>
      <h2 className="min-[981px]:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="reward-totals"
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <span className="font-heading text-[length:var(--fs-18)] font-bold text-ink">Permanent rewards</span>
          <span className="flex items-center gap-2 text-sm text-ink-mute">
            {claimed} of {REWARD_STEPS.length} claimed
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={`size-4 transition-transform ${open ? "rotate-90" : ""}`}>
              <path d="M7.5 5l5 5-5 5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </button>
      </h2>
      <div id="reward-totals" className={`flex flex-col gap-3 max-[981px]:pb-4 min-[981px]:pt-3 ${open ? "" : "max-[981px]:hidden"}`}>
        <p className="-mt-2 text-sm text-ink-mute" data-reward-breakdown>
          {REWARD_COUNT_LABEL}
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div data-reward-stat="points">
            <Gauge done={got.passivePoints} total={total.passivePoints} label="Weapon set points" />
          </div>
          <div data-reward-stat="spirit">
            <Gauge done={got.spirit} total={total.spirit} label="Spirit" />
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-4">
          {(["cold", "lightning", "fire"] as const).map((e) => (
            <Stat key={e} id={e} label={`${ELEMENT_NAME[e]} Resistance`} got={got.resistance[e]} total={total.resistance[e]} unit="%" swatch={ELEMENT_SWATCH[e]} />
          ))}
          <Stat id="life" label="Maximum Life" got={got.life} total={total.life} />
          <Stat id="life-percent" label="Increased Life" got={got.lifePercent} total={total.lifePercent} unit="%" />
          <Stat id="mana-percent" label="Increased Mana" got={got.manaPercent} total={total.manaPercent} unit="%" />
          <Stat id="charm-slot" label="Charm Slots" got={got.charmSlots} total={total.charmSlots} />
          <Stat id="benches" label="Benches" got={got.benches} total={total.benches} />
        </dl>

        <p className="text-xs leading-relaxed text-ink-mute" data-reward-basis>
          <Detail
            text={{
              basic: `Totals count confirmed rewards only. Choice bonuses are extra and depend on what you pick.${reportedPoints ? ` The hand-in at ${reportedWhere} may give +${reportedPoints} more weapon set points, still unconfirmed.` : ""}`,
              pro: `Totals sum the fixed rewards of confirmed rows, one per objective. Choice bonuses (tattoo attribute or resistance, the Venom, Shark Fin, flask and charm picks) are not added, so each resistance total is the base you get whatever you pick.${reportedPoints ? ` The hand-in at ${reportedWhere}: +${reportedPoints} weapon set points reported by guides with no official note, so not counted until a live check.` : ""}`,
            }}
          />
        </p>

        {CHOICE_STEPS.length ? (
          <p className="text-xs leading-relaxed text-ink-mute" data-reward-choices>
            {choicesMade} of {CHOICE_STEPS.length} choice bonuses taken. In 1.0 you can change your pick later
            {FIXED_CHOICES.length ? `, except ${FIXED_CHOICES.map((s) => s.zone ?? s.title).join(", ")}, which is permanent` : ""}
            {UNSURE_CHOICES.length
              ? `. Guides disagree on ${UNSURE_CHOICES.map((s) => s.zone ?? s.title).join(", ")}: check in game.`
              : "."}
          </p>
        ) : null}
      </div>
    </section>
  );
}
