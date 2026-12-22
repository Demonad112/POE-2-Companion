"use client";

import { useState } from "react";
import { campaignActs, type CampaignAct, type CampaignStep } from "@/data/campaign";
import { useCampaignProgress } from "@/hooks/useCampaignProgress";
import { usePrefs } from "@/hooks/usePrefs";
import { CircleToggle } from "@/components/shared/CircleToggle";
import { Gauge } from "@/components/shared/Gauge";
import { SourceFlag } from "@/components/shared/SourceFlag";
import { GlossSegments, glossSegments } from "@/components/shared/Gloss";
import { LEAGUE_QUESTS, leagueNoteForAct, leagueQuestsForAct } from "@/data/leagueQuests";
import { Detail, ProOnly } from "@/components/shared/Detail";
import { useDetailMode } from "@/lib/detailMode";
import { RewardTracker } from "./RewardTracker";
import { actRewardCount, choiceNote, rewardLabel, zoneLine } from "./rewardLabels";

const PLACEHOLDER = "Filled after a live run";

function Step({ step, done, onToggle }: { step: CampaignStep; done: boolean; onToggle: () => void }) {
  const seen = new Set<string>();
  const gloss = (text: string) => <GlossSegments segments={glossSegments(text, seen)} />;
  const why = gloss(step.why);
  const description = gloss(step.description);
  const pro = useDetailMode() === "pro";
  const tips = (step.tips ?? []).map((t, i) => ({ t, i })).filter(({ i }) => pro || step.coreTips?.includes(i));
  const zone = zoneLine(step);
  const badges = (step.rewards ?? []).map(rewardLabel);
  return (
    <li className="relative" data-campaign-step={step.id}>
      <CircleToggle
        done={done}
        onToggle={onToggle}
        label={`Done: ${step.title}`}
        className="absolute top-[0.9rem] left-3 z-[1] pointer-coarse:-left-px pointer-coarse:top-px pointer-coarse:size-11 pointer-coarse:place-items-center"
      />
      <details id={step.id} className={`group scroll-mt-40 border ${done ? "border-line" : "border-line bg-surface-raised shadow-[var(--lift)]"}`}>
        <summary className="flex cursor-pointer list-none items-start gap-2.5 py-2.5 pr-3 pl-10 [&::-webkit-details-marker]:hidden">
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className={`text-[length:var(--fs-16)] ${done ? "text-ink-mute line-through" : "text-ink"}`}>{step.title}</span>
            {zone || badges.length || step.choice || step.tier === "detour" || step.waypoint === false ? (
              <span className="flex flex-wrap items-center gap-1.5 text-xs text-ink-mute" data-step-meta>
                {zone ? <span data-step-zone>{zone}</span> : null}
                {step.waypoint === false ? <span>· No waypoint</span> : null}
                {badges.map((b) => (
                  <span key={b} className="border border-accent/50 bg-accent/10 px-1.5 py-px font-medium text-accent" data-reward-badge>
                    {b}
                  </span>
                ))}
                {step.choice ? (
                  <span className="border border-accent/50 px-1.5 py-px font-medium text-accent" data-reward-badge="choice">
                    Choice
                  </span>
                ) : null}
                {step.tier === "detour" ? (
                  <span className="border border-line-strong px-1.5 py-px font-medium text-ink-dim" data-step-detour>
                    Optional detour
                  </span>
                ) : null}
              </span>
            ) : null}
          </span>
          {step.verified !== "confirmed" ? (
            <span className="shrink-0 border border-accent/40 bg-accent/10 px-2 py-0.5 text-xs font-medium text-[var(--warn)]">⚠ Unverified</span>
          ) : null}
        </summary>
        <div className="space-y-2 border-t border-line px-3 py-3 sm:pl-[4.25rem]">
          <p className="text-sm font-medium text-ink">{why}</p>
          <p className="text-sm leading-relaxed text-ink-dim">{description}</p>
          {step.choice ? (
            <div className="space-y-1 border-l-2 border-accent/50 pl-3 text-sm" data-step-choice>
              <p className="text-ink-dim">Pick one:</p>
              <ul className="list-disc space-y-0.5 pl-4 text-ink marker:text-accent">
                {step.choice.options.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
              <p className="text-xs text-ink-mute" data-choice-note={step.choice.changeable}>
                {choiceNote(step.choice)}
              </p>
            </div>
          ) : null}
          {tips.length ? (
            <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-ink-mute marker:text-accent">
              {tips.map(({ t }) => (
                <li key={t}>{gloss(t)}</li>
              ))}
            </ul>
          ) : null}
          {step.links?.length ? (
            <p className="flex flex-wrap gap-x-3 text-xs text-ink-mute" data-step-links>
              <span>Reference:</span>
              {step.links.map((l) => (
                <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">
                  {l.label}
                </a>
              ))}
            </p>
          ) : null}
          {step.sources?.length ? (
            <ProOnly>
              <p className="text-xs text-ink-mute" data-step-sources>Sources: {step.sources.join(", ")}</p>
            </ProOnly>
          ) : null}
        </div>
      </details>
    </li>
  );
}

/** Optional league-only rows (see `data/leagueQuests.ts`). Not counted in the act progress or the reward tracker. */
function LeagueQuests({ act, done, toggle }: { act: CampaignAct["act"]; done: Set<string>; toggle: (id: string) => void }) {
  const steps = leagueQuestsForAct(act);
  const note = leagueNoteForAct(act);
  if (!steps.length && !note) return null;
  return (
    <section aria-label={`${LEAGUE_QUESTS.league} league quests`} className="flex flex-col gap-2" data-league-quests>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-semibold text-ink">League quests</h3>
        <span className="border border-line-strong px-1.5 py-px text-xs font-medium text-ink-dim" data-league-tag>
          {LEAGUE_QUESTS.league} only
        </span>
      </div>
      <p className="text-sm text-ink-dim">
        {note ?? "Varric's quests for characters in the league. Optional, and not counted in the act progress or the reward tracker."}
      </p>
      {steps.length ? (
        <ol className="space-y-2">
          {steps.map((s) => (
            <Step key={s.id} step={s} done={done.has(s.id)} onToggle={() => toggle(s.id)} />
          ))}
        </ol>
      ) : null}
    </section>
  );
}

function ActPanel({ act, done, toggle }: { act: CampaignAct; done: Set<string>; toggle: (id: string) => void }) {
  const levelText = act.levelTarget ? `${act.levelTarget[0]} to ${act.levelTarget[1]}` : undefined;
  return (
    <section aria-label={act.title} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 min-[981px]:-order-2">
        <h2 className="font-heading text-[length:var(--fs-22)] font-bold text-ink">{act.title}</h2>
        {act.newIn ? <span className="border border-accent px-2 py-0.5 text-xs font-medium text-accent">New in {act.newIn}</span> : null}
        <SourceFlag source={act.source} />
      </div>

      {act.steps.length === 0 ? (
        <div className="card p-6" data-act-placeholder>
          <h3 className="font-semibold text-ink">Filled after a live run</h3>
          <p className="mt-1 text-sm text-ink-dim">
            {act.title} is new in 1.0. Steps are written after a live playthrough, so nothing here is guessed.
          </p>
        </div>
      ) : (
        <ol className="space-y-2">
          {act.steps.map((s) => (
            <Step key={s.id} step={s} done={done.has(s.id)} onToggle={() => toggle(s.id)} />
          ))}
        </ol>
      )}

      {/* Phones reach the ticks first; from 981px up these sit above them. */}
      <ul className="grid gap-3 sm:grid-cols-3 min-[981px]:-order-1">
        {act.checkpoints.map((c) => {
          const text = c.kind === "level" ? levelText : c.text;
          return (
            <li key={c.kind} className="card p-3" data-checkpoint={c.kind}>
              <div className="label-metric">{c.label}</div>
              <div className={`mt-1 text-sm ${text ? "text-ink" : "text-ink-mute"}`}>{text ?? PLACEHOLDER}</div>
            </li>
          );
        })}
      </ul>

      {act.rewardGuide ? (
        <a href={act.rewardGuide.href} className="flex min-h-11 w-fit items-center text-sm text-accent underline">
          {act.rewardGuide.label}
        </a>
      ) : null}

      <LeagueQuests act={act.act} done={done} toggle={toggle} />

      {act.tips?.length ? (
        <ul className="list-disc space-y-1 pl-4 text-sm leading-relaxed text-ink-dim marker:text-accent" data-act-tips>
          {act.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      ) : null}

      {act.mistake ? (
        <div className="border border-danger/40 bg-danger/10 p-3 text-sm text-ink-dim" data-act-mistake>
          <span className="font-semibold text-danger">Common mistake this act: </span>
          {act.mistake}
        </div>
      ) : null}
    </section>
  );
}

export function CampaignChecklist() {
  const { done, toggle } = useCampaignProgress();
  const { currentAct, setCurrentAct } = usePrefs();
  const [picked, setPicked] = useState<number | null>(null);
  const selected = picked ?? currentAct ?? 1;
  const act = campaignActs.find((a) => a.act === selected) ?? campaignActs[0];

  return (
    <div className="flex flex-col gap-4 min-[981px]:gap-5">
      <div role="note" className="border border-accent/40 bg-accent/10 p-3 text-sm text-ink-dim" data-campaign-banner>
        <strong className="text-[var(--warn)]">Checked against 1.0 guides.</strong>{" "}
        <Detail
          text={{
            basic: "Tick each reward as you get it. If the game disagrees with this page, trust the game.",
            pro: "The permanent rewards and the Act 5 route agree across at least two 1.0 guide sites but have not been checked on a live run. Rows marked Unverified have fewer sources; open a row in Pro to see them. Trust the game over this page.",
          }}
        />
      </div>

      <RewardTracker done={done} />

      <nav aria-label="Acts" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {campaignActs.map((a) => {
          const total = a.steps.length;
          const n = a.steps.filter((s) => done.has(s.id)).length;
          const on = a.act === act.act;
          const rw = actRewardCount(a, done);
          return (
            <button
              key={a.act}
              type="button"
              aria-current={on ? "true" : undefined}
              onClick={() => {
                setPicked(a.act);
                setCurrentAct(a.act);
              }}
              className={`card p-2 text-left ${on ? "border-accent" : ""}`}
            >
              <div className="text-sm font-semibold text-ink">{a.title}</div>
              {a.newIn ? <div className="text-[length:var(--fs-11)] text-accent">New in {a.newIn}</div> : null}
              <div className="mt-1 text-[length:var(--fs-11)] text-ink-mute">{total === 0 ? "Not written yet" : `${n}/${total} done`}</div>
              {rw.total > 0 ? (
                <div className="text-[length:var(--fs-11)] text-accent" data-act-rewards>
                  {rw.claimed}/{rw.total} rewards
                </div>
              ) : null}
              {total > 0 ? <Gauge done={n} total={total} label={`${a.title} progress`} hideLabel size="sm" /> : null}
            </button>
          );
        })}
      </nav>

      <ActPanel act={act} done={done} toggle={toggle} />
    </div>
  );
}
