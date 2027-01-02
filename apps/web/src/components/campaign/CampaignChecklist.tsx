"use client";

import dynamic from "next/dynamic";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "@/components/shared/Link";
import { campaignActs, isRewardStep, type CampaignAct, type CampaignStep } from "@/data/campaign";
import { useCampaignProgress } from "@/hooks/useCampaignProgress";
import { usePrefs } from "@/hooks/usePrefs";
import { CircleToggle } from "@/components/shared/CircleToggle";
import { SourceFlag } from "@/components/shared/SourceFlag";
import { LEAGUE_QUESTS, leagueNoteForAct, leagueQuestsForAct } from "@/data/leagueQuests";
import { Detail, ProOnly } from "@/components/shared/Detail";
import { useDetailMode } from "@/lib/detailMode";
import { isShown } from "@/lib/visibleRows";
import { RELIQUARY_CARDS } from "@/data/reliquary";
import type { OpenCard } from "@/components/reliquary/CardView";
import { useReliquary } from "@/hooks/useReliquary";
import { CHECKED_GAME } from "@/data/checkedGame";
import { campaignRoute, openingAct, type RewardState } from "@/lib/campaignRoute";
import { actCards } from "@/lib/reliquaryBinder";
import { MissedRewards } from "./MissedRewards";
import { RouteNav } from "./RouteNav";
import { RewardRow } from "./RewardRow";
import { ShareCard } from "./ShareCard";
import { RewardTracker } from "./RewardTracker";
import { zoneLine } from "./rewardLabels";

/** The full-size card. Its code loads once the page is up, to stay inside the page's size budget. */
const loadCardView = () => import("@/components/reliquary/CardView").then((m) => m.CardView);
const CardView = dynamic(loadCardView, { ssr: false });

/** The glossary links in the guide text. Loaded after the page is up, so the text shows plain until then (and offline). */
const GlossContext = createContext<typeof import("@/components/shared/Gloss") | null>(null);

const CARD_BY_ID = new Map(RELIQUARY_CARDS.map((c) => [c.id, c]));
const STEP_BY_ID = new Map(campaignActs.flatMap((a) => a.steps.map((s) => [s.id, s] as const)));

/** What a reward's row needs from the Reliquary; route zones and league quests have none. */
interface RowProps {
  state: RewardState;
  picks: readonly (number | null)[] | undefined;
  onOpen: (from: HTMLElement | undefined, back: boolean) => void;
}

function Step({ step, done, onToggle, row }: { step: CampaignStep; done: boolean; onToggle: () => void; row?: RowProps }) {
  const seen = new Set<string>();
  const glossary = useContext(GlossContext);
  const gloss = (text: string) => (glossary ? <glossary.GlossSegments segments={glossary.glossSegments(text, seen)} /> : text);
  const pro = useDetailMode() === "pro";
  const tips = (step.tips ?? []).map((t, i) => ({ t, i })).filter(({ i }) => pro || step.coreTips?.includes(i));
  const card = CARD_BY_ID.get(step.id);
  const reference = tips.length || (pro && step.sources?.length) ? (
    <>
      {tips.length ? (
        <ul className="list-disc space-y-1 pl-4 text-sm leading-relaxed text-ink-mute marker:text-accent">
          {tips.map(({ t }) => (
            <li key={t}>{gloss(t)}</li>
          ))}
        </ul>
      ) : null}
      {step.sources?.length ? (
        <ProOnly>
          <p className="text-sm text-ink-mute" data-step-sources>Sources: {step.sources.join(", ")}</p>
        </ProOnly>
      ) : null}
    </>
  ) : null;
  if (row) {
    // A bench has no card back to hold the reason, so it goes with the tips.
    const why = card ? null : <p className="text-sm text-ink-dim">{gloss(step.why)}</p>;
    return (
      <RewardRow step={step} card={card} onToggle={onToggle} {...row}>
        {why || reference ? <>{why}{reference}</> : null}
      </RewardRow>
    );
  }
  const why = gloss(step.why);
  const description = gloss(step.description);
  const zone = zoneLine(step);
  return (
    <li className="relative" data-campaign-step={step.id}>
      <CircleToggle
        done={done}
        onToggle={onToggle}
        label={`Done: ${step.title}`}
        className="absolute top-[0.9rem] left-3 z-[1] pointer-coarse:-left-px pointer-coarse:top-px pointer-coarse:size-11 pointer-coarse:place-items-center"
      />
      <details id={step.id} className={`group scroll-mt-40 rounded-(--radius) border border-line ${done ? "" : "bg-surface-raised shadow-[var(--lift)]"}`}>
        <summary className="flex cursor-pointer list-none items-start gap-2.5 py-2.5 pr-3 pl-10 [&::-webkit-details-marker]:hidden">
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className={`text-[length:var(--fs-16)] ${done ? "text-ink-mute line-through" : "text-ink"}`}>{step.title}</span>
            {zone || step.tier === "detour" || step.waypoint === false ? (
              <span className="flex flex-wrap items-center gap-1.5 text-sm text-ink-mute" data-step-meta>
                {zone ? <span data-step-zone>{zone}</span> : null}
                {step.waypoint === false ? <span>· No waypoint</span> : null}
                {step.tier === "detour" ? <span data-step-detour>· Optional detour</span> : null}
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

/** One closed line under the route. */
function Fold({ title, note, id, children, ...data }: { title: string; note: string; id?: string; children: ReactNode }) {
  return (
    <details id={id} className="fold" {...data}>
      <summary className="fold-line">
        <span className="fold-title">{title}</span>
        <span className="fold-note">{note}</span>
      </summary>
      <div className="fold-body">{children}</div>
    </details>
  );
}

/**
 * The act's main route, zone by zone (Acts 5 and 6). Closed and uncounted, so every act opens on its reward cards alone.
 * A zone with a reward has its card above, so here it only links there and keeps the zones in play order.
 */
function RouteSection({ act, done, setDone }: { act: CampaignAct; done: Set<string>; setDone: (id: string, checked: boolean) => void }) {
  if (act.steps.every(isRewardStep)) return null;
  return (
    <Fold title={`${act.title} route`} note="Every zone in order, not counted" data-act-route>
      <ol className="space-y-2">
        {act.steps.map((s) =>
          isRewardStep(s) ? (
            <li key={s.id} data-route-reward={s.id}>
              <a href={`#${s.id}`} className="act-route-reward">
                <span className="text-ink-mute">{zoneLine(s)}</span>
                <span className="text-accent underline underline-offset-2">Reward: {CARD_BY_ID.get(s.id)?.name ?? s.title}</span>
              </a>
            </li>
          ) : (
            <Step key={s.id} step={s} done={done.has(s.id)} onToggle={() => setDone(s.id, !done.has(s.id))} />
          ),
        )}
      </ol>
    </Fold>
  );
}

/** Optional league-only rows (see `data/leagueQuests.ts`). Not counted in the act progress or the reward tracker. */
function LeagueQuests({ act, done, setDone }: { act: CampaignAct["act"]; done: Set<string>; setDone: (id: string, checked: boolean) => void }) {
  const steps = leagueQuestsForAct(act).filter(isShown);
  const note = leagueNoteForAct(act);
  if (!steps.length && !note) return null;
  return (
    <Fold title="League quests" note={steps.length ? `${steps.length}, optional` : `None in Act ${act}`} data-league-quests>
      <p className="text-sm text-ink-dim">
        <strong className="text-ink" data-league-tag>{LEAGUE_QUESTS.league} only.</strong>{" "}
        {note ?? "Varric's quests for characters in the league. Optional, and not counted in the act progress or the reward tracker."}
      </p>
      {steps.length ? (
        <ol className="mt-3 space-y-2">
          {steps.map((s) => (
            <Step key={s.id} step={s} done={done.has(s.id)} onToggle={() => setDone(s.id, !done.has(s.id))} />
          ))}
        </ol>
      ) : null}
    </Fold>
  );
}

/** What the act does to resistances, what its rewards add up to, tips and the common mistake. */
function ActNotes({ act }: { act: CampaignAct }) {
  const levelText = act.levelTarget ? `${act.levelTarget[0]} to ${act.levelTarget[1]}` : undefined;
  return (
    <section aria-label={`${act.title} notes`} className="act-notes">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="act-notes-title">{act.title} notes</h2>
        {act.newIn ? <span className="chip border border-accent-line text-accent">New in {act.newIn}</span> : null}
        <SourceFlag source={act.source} />
      </div>
      {act.checkpoints.map((c) => {
        const text = c.kind === "level" ? levelText : c.text;
        return text ? (
          <p key={c.kind} data-checkpoint={c.kind}>
            <strong>{c.label}.</strong> {text}
          </p>
        ) : null;
      })}
      {act.mistake ? (
        <p data-act-mistake>
          <strong>Common mistake.</strong> {act.mistake}
        </p>
      ) : null}
      {act.tips?.length ? (
        <ul className="list-disc space-y-1 pl-4 marker:text-accent" data-act-tips>
          {act.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      ) : null}
      {act.rewardGuides?.length ? (
        <p className="flex flex-wrap gap-x-5" data-reward-guides>
          {act.rewardGuides.map((l) => (
            <a key={l.href} href={l.href} className="flex min-h-11 w-fit items-center text-accent underline">
              {l.label}
            </a>
          ))}
        </p>
      ) : null}
    </section>
  );
}

/** `forgemarks` is the league's Forgemark reference, folded under the route while the league is on. */
export function CampaignChecklist({ forgemarks }: { forgemarks?: { id: string; body: ReactNode } }) {
  const { done, setDone } = useCampaignProgress();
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
  const route = campaignRoute(done);
  const selected = picked ?? openingAct(route, currentAct);
  const act = campaignActs.find((a) => a.act === selected) ?? campaignActs[0];
  const steps = act.steps.filter(isRewardStep);
  const stateOf = new Map(route.acts.flatMap((a) => a.steps.map((s) => [s.id, s.state] as const)));
  const shown = route.acts.find((a) => a.act === act.act)!;
  const onward = campaignActs.find((a) => a.act === act.act + 1);
  // The next reward is in the act after this one: the way there is the step to take.
  const actFinished = !shown.steps.some((s) => s.state === "next") && (onward ? route.acts[onward.act - 1]!.steps.some((s) => s.state === "next") : route.nextId === null);

  const nav = useRef<HTMLDivElement>(null);
  const pickAct = (n: number) => {
    setPicked(n);
    setCurrentAct(n);
  };
  const goOn = (n: number) => {
    pickAct(n);
    // Back to the top of the route, where the new act starts.
    nav.current?.scrollIntoView({ block: "start" });
    nav.current?.querySelectorAll("button")[n - 1]?.focus({ preventScroll: true });
  };

  // A claim swaps the row it was made in, so its button is gone: focus moves to the one in its place.
  const [said, setSaid] = useState("");
  const landOn = useRef<string | null>(null);
  useEffect(() => {
    const id = landOn.current;
    if (!id || opened) return;
    landOn.current = null;
    if (document.activeElement && document.activeElement !== document.body) return;
    const button = (row: string) => document.querySelector<HTMLElement>(`${row} button[aria-label^="Done:"]`);
    (button(`[data-campaign-step="${id}"]`) ?? button("[data-campaign-step]"))?.focus({ preventScroll: true });
  }, [done, opened]);
  const claim = async (id: string, checked: boolean) => {
    landOn.current = id;
    // Stay on this act when its last reward is claimed, so the claim can be taken back; the end of the route leads on.
    setPicked(act.act);
    const result = await setDone(id, checked);
    if (!result.ok) {
      if (landOn.current === id) landOn.current = null;
      return;
    }
    setSaid(`${CARD_BY_ID.get(id)?.name ?? "Bench"} ${checked ? "claimed" : "unclaimed"}.`);
  };
  const open = (id: string) => (from: HTMLElement | undefined, back: boolean) =>
    setOpened({ id, from, back, list: actCards(CARD_BY_ID.get(id)!.act).map((c) => c.id) });
  const missed = route.missedIds
    .filter((id) => !steps.some((s) => s.id === id))
    .map((id) => ({ step: STEP_BY_ID.get(id)!, card: CARD_BY_ID.get(id), picks: reliquary.picks[id], onToggle: () => claim(id, true), onOpen: open(id) }));

  return (
    <GlossContext value={glossary}>
      <header className="campaign-title">
        <h1 data-vt="campaign">Campaign</h1>
        <p data-campaign-count>
          {route.claimed} of {route.total} rewards claimed
        </p>
      </header>
      <div ref={nav} className="route-nav-wrap">
        <RouteNav route={route} act={act.act} onPick={pickAct} />
      </div>
      <p className="sr-only" role="status">{said}</p>

      <div className="campaign-grid">
        <section aria-label={act.title} className="campaign-main">
          <MissedRewards rows={missed} />
          <h2 className="sr-only">{act.title} rewards</h2>
          <ol className="route-thread">
            {steps.map((s) => (
              <Step
                key={s.id}
                step={s}
                done={done.has(s.id)}
                onToggle={() => claim(s.id, !done.has(s.id))}
                row={{ state: stateOf.get(s.id)!, picks: reliquary.picks[s.id], onOpen: open(s.id) }}
              />
            ))}
            <li className="route-on" data-route-on>
              {onward ? (
                <button type="button" className={actFinished ? "btn btn-primary" : "route-on-link"} onClick={() => goOn(onward.act)}>
                  On to {onward.title}: {route.acts[onward.act - 1]!.steps.length} rewards
                </button>
              ) : (
                <Link href="/checklist" className={actFinished ? "btn btn-primary" : "route-on-link"}>
                  On to the endgame checklist
                </Link>
              )}
            </li>
          </ol>

          <div className="folds">
            <RouteSection key={`route-${act.act}`} act={act} done={done} setDone={setDone} />
            <LeagueQuests key={`league-${act.act}`} act={act.act} done={done} setDone={setDone} />
            <RewardTracker done={done} />
            {forgemarks ? (
              <Fold id={forgemarks.id} title="Upgrading Forgemarks" note="Varric’s Reforging Bench">
                {forgemarks.body}
              </Fold>
            ) : null}
          </div>

          <p className="campaign-source" data-campaign-banner>
            Checked against 1.0 guides, up to patch {CHECKED_GAME.patch}.{" "}
            <Detail
              text={{
                basic: "If the game disagrees with this page, trust the game.",
                pro: "The permanent rewards and the Act 5 and 6 routes agree across at least two 1.0 guide sites but have not been checked on a live run. Trust the game over this page.",
              }}
            />{" "}
            Your claims are saved in this browser.
          </p>
        </section>

        <aside className="campaign-rail" aria-label="Reliquary and act notes">
          <ShareCard reliquary={reliquary} onOpen={setOpened} />
          <ActNotes act={act} />
        </aside>
      </div>

      {opened ? (
        <CardView
          key={opened.id}
          open={opened}
          lit={done}
          picks={reliquary.picks}
          onClaim={(id) => claim(id, true)}
          onUnclaim={(id) => claim(id, false)}
          onPick={reliquary.setPick}
          onClose={() => setOpened(null)}
        />
      ) : null}
    </GlossContext>
  );
}
