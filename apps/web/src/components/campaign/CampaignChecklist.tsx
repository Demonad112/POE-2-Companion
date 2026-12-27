"use client";

import dynamic from "next/dynamic";
import { createContext, useContext, useEffect, useState } from "react";
import { campaignActs, isRewardStep, type CampaignAct, type CampaignStep } from "@/data/campaign";
import { useCampaignProgress } from "@/hooks/useCampaignProgress";
import { usePrefs } from "@/hooks/usePrefs";
import { CircleToggle } from "@/components/shared/CircleToggle";
import { Gauge } from "@/components/shared/Gauge";
import { SourceFlag } from "@/components/shared/SourceFlag";
import { LEAGUE_QUESTS, leagueNoteForAct, leagueQuestsForAct } from "@/data/leagueQuests";
import { Detail, ProOnly } from "@/components/shared/Detail";
import { useDetailMode } from "@/lib/detailMode";
import { isShown } from "@/lib/visibleRows";
import { RELIQUARY_CARDS } from "@/data/reliquary";
import type { OpenCard } from "@/components/reliquary/CardView";
import { useReliquary } from "@/hooks/useReliquary";
import { actCards, binderState } from "@/lib/reliquaryBinder";
import { RewardRow } from "./RewardRow";
import { ShareCard } from "./ShareCard";
import { RewardTracker } from "./RewardTracker";
import { actRewardCount, rewardLabel, zoneLine } from "./rewardLabels";

/** The full-size card. Its code loads once the page is up, to stay inside the page's size budget. */
const loadCardView = () => import("@/components/reliquary/CardView").then((m) => m.CardView);
const CardView = dynamic(loadCardView, { ssr: false });

/** The glossary links in the guide text. Loaded after the page is up, so the text shows plain until then (and offline). */
const GlossContext = createContext<typeof import("@/components/shared/Gloss") | null>(null);

const CARD_BY_ID = new Map(RELIQUARY_CARDS.map((c) => [c.id, c]));

/** A card step and what its row needs from the Reliquary; route zones, benches and league quests have none. */
interface CardProps {
  next: boolean;
  picks: readonly (number | null)[] | undefined;
  onOpen: (from: HTMLElement | undefined, back: boolean) => void;
}

function Step({ step, done, onToggle, cardProps }: { step: CampaignStep; done: boolean; onToggle: () => void; cardProps?: CardProps }) {
  const seen = new Set<string>();
  const glossary = useContext(GlossContext);
  const gloss = (text: string) => (glossary ? <glossary.GlossSegments segments={glossary.glossSegments(text, seen)} /> : text);
  const why = gloss(step.why);
  const description = gloss(step.description);
  const pro = useDetailMode() === "pro";
  const tips = (step.tips ?? []).map((t, i) => ({ t, i })).filter(({ i }) => pro || step.coreTips?.includes(i));
  const zone = zoneLine(step);
  const card = cardProps ? CARD_BY_ID.get(step.id) : undefined;
  const badges = (step.rewards ?? []).map(rewardLabel);
  const reference = tips.length || (pro && step.sources?.length) ? (
    <>
      {tips.length ? (
        <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-ink-mute marker:text-accent">
          {tips.map(({ t }) => (
            <li key={t}>{gloss(t)}</li>
          ))}
        </ul>
      ) : null}
      {step.sources?.length ? (
        <ProOnly>
          <p className="text-xs text-ink-mute" data-step-sources>Sources: {step.sources.join(", ")}</p>
        </ProOnly>
      ) : null}
    </>
  ) : null;
  if (card && cardProps) {
    return (
      <RewardRow step={step} card={card} done={done} onToggle={onToggle} {...cardProps}>
        {reference}
      </RewardRow>
    );
  }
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
            {zone || badges.length || step.tier === "detour" || step.waypoint === false ? (
              <span className="flex flex-wrap items-center gap-1.5 text-xs text-ink-mute" data-step-meta>
                {zone ? <span data-step-zone>{zone}</span> : null}
                {step.waypoint === false ? <span>· No waypoint</span> : null}
                {badges.map((b) => (
                  <span key={b} className="border border-accent/50 bg-accent/10 px-1.5 py-px font-medium text-accent" data-reward-badge>
                    {b}
                  </span>
                ))}
                {step.tier === "detour" ? (
                  <span className="border border-line-strong px-1.5 py-px font-medium text-ink-dim" data-step-detour>
                    Optional detour
                  </span>
                ) : null}
              </span>
            ) : null}
          </span>
        </summary>
        <div className="space-y-2 border-t border-line px-3 py-3 sm:pl-[4.25rem]">
          <p className="text-sm font-medium text-ink">{why}</p>
          <p className="text-sm leading-relaxed text-ink-dim">{description}</p>
          {reference}
        </div>
      </details>
    </li>
  );
}

/**
 * The act's main route, zone by zone (Acts 5 and 6). Closed and uncounted, so every act opens on its reward cards alone.
 * A zone with a reward has its card above, so here it only links there and keeps the zones in play order.
 */
function RouteSection({ act, done, toggle }: { act: CampaignAct; done: Set<string>; toggle: (id: string) => void }) {
  if (act.steps.every(isRewardStep)) return null;
  return (
    <details className="act-route" data-act-route>
      <summary>
        <span className="act-route-title">{act.title} route</span>
        <span className="act-route-note">Every zone in order. Not counted in the act progress.</span>
      </summary>
      <ol className="space-y-2 pb-1">
        {act.steps.map((s) =>
          isRewardStep(s) ? (
            <li key={s.id} data-route-reward={s.id}>
              <a href={`#${s.id}`} className="act-route-reward">
                <span className="text-ink-mute">{zoneLine(s)}</span>
                <span className="text-accent underline underline-offset-2">Reward: {CARD_BY_ID.get(s.id)?.name ?? s.title}</span>
              </a>
            </li>
          ) : (
            <Step key={s.id} step={s} done={done.has(s.id)} onToggle={() => toggle(s.id)} />
          ),
        )}
      </ol>
    </details>
  );
}

/** Optional league-only rows (see `data/leagueQuests.ts`). Not counted in the act progress or the reward tracker. */
function LeagueQuests({ act, done, toggle }: { act: CampaignAct["act"]; done: Set<string>; toggle: (id: string) => void }) {
  const steps = leagueQuestsForAct(act).filter(isShown);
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

function ActPanel({ act, done, toggle, cardProps }: { act: CampaignAct; done: Set<string>; toggle: (id: string) => void; cardProps: (id: string) => CardProps }) {
  const levelText = act.levelTarget ? `${act.levelTarget[0]} to ${act.levelTarget[1]}` : undefined;
  return (
    <section aria-label={act.title} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 min-[981px]:-order-2">
        <h2 className="font-heading text-[length:var(--fs-22)] font-bold text-ink">{act.title}</h2>
        {act.newIn ? <span className="border border-accent px-2 py-0.5 text-xs font-medium text-accent">New in {act.newIn}</span> : null}
        <SourceFlag source={act.source} />
      </div>

      <ol className="space-y-2">
        {act.steps.filter(isRewardStep).map((s) => (
          <Step key={s.id} step={s} done={done.has(s.id)} onToggle={() => toggle(s.id)} cardProps={cardProps(s.id)} />
        ))}
      </ol>

      <RouteSection key={act.act} act={act} done={done} toggle={toggle} />

      {/* Phones reach the ticks first; from 981px up these sit above them. */}
      <ul className="grid gap-3 sm:auto-cols-fr sm:grid-flow-col min-[981px]:-order-1">
        {act.checkpoints.map((c) => {
          const text = c.kind === "level" ? levelText : c.text;
          return text ? (
            <li key={c.kind} className="card p-3" data-checkpoint={c.kind}>
              <div className="label-metric">{c.label}</div>
              <div className="mt-1 text-sm text-ink">{text}</div>
            </li>
          ) : null;
        })}
      </ul>

      {act.rewardGuides?.length ? (
        <p className="flex flex-wrap gap-x-5" data-reward-guides>
          {act.rewardGuides.map((l) => (
            <a key={l.href} href={l.href} className="flex min-h-11 w-fit items-center text-sm text-accent underline">
              {l.label}
            </a>
          ))}
        </p>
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
  const reliquary = useReliquary();
  const { currentAct, setCurrentAct } = usePrefs();
  const [picked, setPicked] = useState<number | null>(null);
  const [opened, setOpened] = useState<OpenCard | null>(null);
  // A link to a step (Home's Next line) opens its act first; HashHighlight then scrolls to it.
  useEffect(() => {
    const openAct = () => {
      const id = window.location.hash.slice(1);
      const linked = campaignActs.find((a) => a.steps.some((s) => s.id === id));
      if (!linked) return;
      setPicked(linked.act);
    };
    openAct();
    window.addEventListener("hashchange", openAct);
    return () => window.removeEventListener("hashchange", openAct);
  }, []);
  const [glossary, setGlossary] = useState<typeof import("@/components/shared/Gloss") | null>(null);
  useEffect(() => {
    // Ahead of the first tap. Offline it fails quietly and the tap tries again.
    loadCardView().catch(() => undefined);
    let live = true;
    import("@/components/shared/Gloss").then((m) => live && setGlossary(m), () => undefined);
    return () => {
      live = false;
    };
  }, []);
  const selected = picked ?? currentAct ?? 1;
  const act = campaignActs.find((a) => a.act === selected) ?? campaignActs[0];

  const nextCard = binderState(done).next?.id;

  return (
    <div className="flex flex-col gap-3 min-[981px]:gap-5">
      <ShareCard reliquary={reliquary} onOpen={setOpened} />

      <nav aria-label="Acts" className="grid grid-cols-6 gap-1.5 sm:gap-2">
        {campaignActs.map((a) => {
          const on = a.act === act.act;
          const { claimed: n, total } = actRewardCount(a, done);
          return (
            <button
              key={a.act}
              type="button"
              aria-current={on ? "true" : undefined}
              onClick={() => {
                setPicked(a.act);
                setCurrentAct(a.act);
              }}
              className={`act-tab card p-2 max-sm:px-0.5 text-left ${on ? "border-accent" : ""}`}
            >
              <div className="text-sm font-semibold text-ink">{a.title}</div>
              <div className="mt-1 text-[length:var(--fs-11)] text-ink-mute" data-act-rewards>
                {total === 0 ? "Not written yet" : <>{n}/{total}<span className="act-tab-extra"> rewards</span></>}
              </div>
              {total > 0 ? (
                <div className="max-[981px]:hidden">
                  <Gauge done={n} total={total} label={`${a.title} progress`} hideLabel size="sm" />
                </div>
              ) : null}
            </button>
          );
        })}
      </nav>

      <GlossContext value={glossary}>
        <ActPanel
          act={act}
          done={done}
          toggle={toggle}
          cardProps={(id) => ({
            next: id === nextCard,
            picks: reliquary.picks[id],
            onOpen: (from, back) => setOpened({ id, from, back, list: actCards(act.act).map((c) => c.id) }),
          })}
        />
      </GlossContext>

      <RewardTracker done={done} />

      {opened ? (
        <CardView
          key={opened.id}
          open={opened}
          lit={done}
          picks={reliquary.picks}
          onClaim={toggle}
          onUnclaim={toggle}
          onPick={reliquary.setPick}
          onClose={() => setOpened(null)}
        />
      ) : null}

      <div role="note" className="border border-accent/40 bg-accent/10 p-3 text-sm text-ink-dim" data-campaign-banner>
        <strong className="text-[var(--warn)]">Checked against 1.0 guides.</strong>{" "}
        <Detail
          text={{
            basic: "Tick each reward as you get it. If the game disagrees with this page, trust the game.",
            pro: "The permanent rewards and the Act 5 and 6 routes agree across at least two 1.0 guide sites but have not been checked on a live run. Trust the game over this page.",
          }}
        />
      </div>
    </div>
  );
}
