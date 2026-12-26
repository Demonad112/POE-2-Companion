"use client";

import { useEffect, useRef, useState } from "react";
import { RELIQUARY_CARDS } from "@/data/reliquary";
import { useReliquary } from "@/hooks/useReliquary";
import { litCards } from "@/lib/reliquary";
import { totalsRow } from "@/lib/reliquaryTotals";
import { filterDeck, inspectedCard, openPicks, type ActFilter, type StatusFilter } from "@/lib/reliquaryDeck";
import { Segmented } from "@/components/shared/controls";
import { CardFan } from "./CardFan";
import { Inspector } from "./Inspector";
import { ReliquaryCard } from "./ReliquaryCard";
import { ReliquaryIcon } from "./ReliquaryIcon";

const ACTS: { value: ActFilter; label: string }[] = [
  { value: "all", label: "All acts" },
  ...(["1", "2", "3", "4", "5", "6"] as const).map((value) => ({ value, label: `Act ${value}` })),
];
const STATUSES: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "lit", label: "Lit" },
  { value: "missing", label: "Missing" },
];
const SPREADS = [
  { value: "tight", label: "Tight fan" },
  { value: "wide", label: "Wide fan" },
] as const;

const NONE: ReadonlySet<string> = new Set();

export function ReliquaryPage() {
  const { lit, picks, totals, toggle, setPick, claimAll, reset, undo } = useReliquary();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [spread, setSpread] = useState<"tight" | "wide">("tight");
  const [act, setAct] = useState<ActFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [kept, setKept] = useState(NONE);
  const [bulk, setBulk] = useState<"claimed" | "reset" | null>(null);
  const stage = useRef<HTMLElement>(null);

  // A link to a card (/reliquary/#<step id>) selects it; the inspector then carries that id for HashHighlight to scroll to.
  useEffect(() => {
    const select = () => {
      const id = window.location.hash.slice(1);
      if (RELIQUARY_CARDS.some((c) => c.id === id)) setSelectedId(id);
    };
    select();
    window.addEventListener("hashchange", select);
    return () => window.removeEventListener("hashchange", select);
  }, []);

  const hand = litCards(lit);
  const card = inspectedCard(RELIQUARY_CARDS, hand, selectedId);
  const deck = filterDeck(RELIQUARY_CARDS, lit, act, status, kept);
  const allLit = totals.lit === totals.total;
  const untouched = totals.lit === 0 && !Object.values(picks).some((p) => p.some((n) => n !== null));

  const flip = (id: string) => {
    toggle(id);
    setSelectedId(id);
  };
  const extras = [
    ...(totals.manaPercent ? [`+${totals.manaPercent}% Mana`] : []),
    ...(totals.charmSlots ? [`+${totals.charmSlots} charm ${totals.charmSlots === 1 ? "slot" : "slots"}`] : []),
  ];

  return (
    <div className="flex flex-col gap-5" data-reliquary>
      <section aria-label="Totals" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="tabular text-sm text-ink-dim" data-lit-count>
            <strong className="text-ink">{totals.lit} / {totals.total}</strong> claimed
          </p>
          <div className="flex gap-2">
            {/* aria-disabled, not disabled: the button keeps focus after it has done its work. */}
            <button
              type="button"
              className="btn btn-sm"
              aria-disabled={allLit || undefined}
              onClick={() => {
                if (allLit) return;
                claimAll();
                setBulk("claimed");
              }}
            >
              Claim all
            </button>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              aria-disabled={untouched || undefined}
              onClick={() => {
                if (untouched) return;
                reset();
                setBulk("reset");
              }}
            >
              Reset
            </button>
          </div>
        </div>
        <div role="status">
          {undo && bulk ? (
            <div className="rlq-undo">
              <span>{bulk === "claimed" ? "All 26 cards claimed." : "All 26 cards reset."}</span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  undo();
                  setBulk(null);
                }}
              >
                Undo
              </button>
            </div>
          ) : null}
        </div>
        <ul className="rlq-totals" aria-label="Bonus totals">
          {totalsRow(totals).map((t) => (
            <li key={t.key} className="rlq-total" data-total={t.key}>
              <span className="rlq-total-icon" aria-hidden><ReliquaryIcon icon={t.icon} /></span>
              <strong>{t.value}</strong>
              <span>{t.label}</span>
            </li>
          ))}
        </ul>
        {extras.length || totals.picks.length ? (
          <ul className="rlq-extras" aria-label="Other bonuses" data-extras>
            {extras.map((e) => <li key={e}>{e}</li>)}
            {totals.picks.map((p, i) => <li key={`${p.id}-${i}`}>{p.name}: {p.text}</li>)}
          </ul>
        ) : null}
      </section>

      <section ref={stage} aria-labelledby="rlq-hand" className="rlq-stage scroll-mt-32">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="rlq-hand" className="font-heading text-[length:var(--fs-22)] font-bold text-ink">Your hand</h2>
          <Segmented kind="toggle" label="Fan spread" options={SPREADS} value={spread} onChange={setSpread} />
        </div>
        <CardFan
          cards={hand}
          picks={picks}
          size="hand"
          spread={spread}
          selectedId={card.id}
          onSelect={setSelectedId}
          label="Claimed cards"
          empty={<p className="rlq-empty">No cards yet. Tap a card in the deck to claim it.</p>}
        />
        <Inspector
          card={card}
          lit={lit.has(card.id)}
          picks={picks[card.id]}
          onToggle={() => flip(card.id)}
          onPick={(choice, option) => {
            setSelectedId(card.id);
            setPick(card.id, choice, option);
          }}
        />
      </section>

      <section aria-labelledby="rlq-deck" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="rlq-deck" className="font-heading text-[length:var(--fs-22)] font-bold text-ink">Campaign deck</h2>
          <p className="tabular text-xs text-ink-mute" aria-live="polite" data-deck-count>
            {deck.length} {deck.length === 1 ? "card" : "cards"}
          </p>
        </div>
        <div className="flex min-w-0 flex-col gap-2 min-[981px]:flex-row min-[981px]:justify-between">
          <Segmented kind="toggle" label="Act" options={ACTS} value={act} scroll onChange={(v) => { setAct(v); setKept(NONE); }} />
          <Segmented kind="toggle" label="Status" options={STATUSES} value={status} onChange={(v) => { setStatus(v); setKept(NONE); }} className="w-fit" />
        </div>
        {deck.length ? (
          <ul className="rlq-deck">
            {deck.map((c) => {
              const on = lit.has(c.id);
              const open = openPicks(c, picks[c.id]);
              const pickLabel = open > 1 ? `Pick ${open} bonuses` : "Pick a bonus";
              return (
                <li key={c.id} data-deck-card={c.id}>
                  <ReliquaryCard
                    card={c}
                    lit={on}
                    picks={picks[c.id]}
                    size="deck"
                    selected={c.id === card.id}
                    onPress={() => {
                      setKept((k) => new Set(k).add(c.id));
                      flip(c.id);
                    }}
                    pressLabel={on ? "Mark missing" : "Claim card"}
                  />
                  <p className="rlq-deck-meta">Act {c.act} · {c.zone}</p>
                  {on && open ? (
                    <button
                      type="button"
                      className="rlq-deck-pick"
                      aria-label={`${pickLabel} for ${c.name}`}
                      onClick={() => {
                        setSelectedId(c.id);
                        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                        stage.current?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "end" });
                      }}
                    >
                      {pickLabel}
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rlq-empty" data-deck-empty>{status === "lit" ? "No lit cards here yet." : "Nothing missing here."}</p>
        )}
      </section>
    </div>
  );
}
