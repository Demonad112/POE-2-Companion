import { TIER_LIST_PATCH } from "@/data/strategies";

const STRATEGY_TIER_STYLES: Record<string, string> = {
  S: "gold-surface border-[var(--accent)]",
  A: "border-good/40 bg-good/10 text-[var(--good)]",
  B: "border-line bg-surface-sunken text-ink-dim",
  C: "border-line bg-surface-sunken text-ink-mute",
};

export function StrategyTierBadge({ tier }: { tier?: string }) {
  return (
    <span
      title={tier ? `${tier} tier on the ${TIER_LIST_PATCH} creator tier list` : `Not ranked by a ${TIER_LIST_PATCH} source`}
      className={`inline-flex size-6 shrink-0 items-center justify-center border font-mono text-xs font-bold ${
        tier ? STRATEGY_TIER_STYLES[tier] : "border-line text-ink-mute"
      }`}
    >
      {tier ?? "–"}
    </span>
  );
}
