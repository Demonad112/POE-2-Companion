import { RELIQUARY_CARDS } from "@/data/reliquary";
import { totalsRow, type ReliquaryTotals } from "@/lib/reliquaryTotals";

/** The plain text "Copy build summary" puts on the clipboard: count, totals, chosen bonuses and what is left. */
export function reliquarySummary(lit: ReadonlySet<string>, totals: ReliquaryTotals, patch: string): string {
  const left = RELIQUARY_CARDS.filter((c) => !lit.has(c.id)).map((c) => c.name);
  const bonuses = totalsRow(totals).map((r) => `${r.label} ${r.value}`);
  if (totals.manaPercent) bonuses.push(`Mana +${totals.manaPercent}%`);
  if (totals.charmSlots) bonuses.push(`Charm slots +${totals.charmSlots}`);
  return [
    `PoE2 Endgame Companion: Campaign Reliquary (patch ${patch})`,
    `Lit: ${totals.lit}/${totals.total} cards`,
    `Bonuses: ${bonuses.join(" · ")}`,
    ...(totals.picks.length ? [`Chosen: ${totals.picks.map((p) => `${p.name}: ${p.text}`).join(" · ")}`] : []),
    left.length ? `Still to get: ${left.join(", ")}` : "Every campaign reward claimed.",
  ].join("\n");
}
