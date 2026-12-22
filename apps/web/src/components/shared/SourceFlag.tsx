import type { SourceRef } from "@/lib/types";
import { citationUrl } from "@/data/sourceMeta";
import { LIVE_PATCH } from "@/lib/constants";
import { lineLabel, predatesLine } from "@/lib/patch";

const STYLES: Record<string, string> = {
  unverified: "bg-accent/10 text-[var(--warn)] border-accent/40",
  conflicting: "bg-danger/20 text-[var(--danger)] border-danger/40",
};

const LABELS: Record<string, string> = {
  unverified: "Unverified",
  conflicting: "Conflicting sources",
};

export function SourceFlag({
  source,
  livePatch = LIVE_PATCH,
  compact = false,
  hideUnverified = false,
}: {
  source: SourceRef;
  livePatch?: string;
  compact?: boolean;
  /** Atlas traps and search strings show without the label (see `lib/visibleRows`). */
  hideUnverified?: boolean;
}) {
  const links = (source.citations ?? [])
    .map((c) => citationUrl(c))
    .filter((l): l is { href: string; label: string } => l !== null);

  // Written for an earlier league line (0.5 content once 1.0 is live): flagged whatever its verification said.
  const old = predatesLine(source.asOfPatch, livePatch);
  if (!compact && source.verified === "confirmed" && links.length === 0 && !old) return null;

  const citationLinks = links.map((link) => (
    <a
      key={link.href}
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      title={`Watch the source video at ${link.label}${source.note ? ` — ${source.note}` : ""}`}
      className="hit-area inline-flex items-center gap-0.5 border border-line px-1.5 py-0.5 font-mono text-[length:var(--fs-11)] text-ink-mute transition-colors hover:border-[var(--accent)]/40 hover:text-[var(--accent)]"
    >
      ▶ {link.label}
    </a>
  ));

  if (compact) {
    let label: string;
    let style: string;
    let detail: string;

    if (source.verified === "conflicting") {
      label = `⚠ ${LABELS.conflicting}`;
      style = STYLES.conflicting;
      detail =
        source.note ??
        (old
          ? `Written for patch ${source.asOfPatch}; not yet re-checked for ${livePatch}.`
          : "Verify in-game — source data may be stale.");
    } else if (old) {
      label = `⚠ Written for ${lineLabel(source.asOfPatch)}`;
      style = STYLES.unverified;
      const base = `Written for patch ${source.asOfPatch}; not yet re-checked for ${livePatch}.`;
      detail = source.note ? `${base} ${source.note}` : base;
    } else if (source.verified !== "confirmed") {
      label = `⚠ ${LABELS[source.verified]}`;
      style = STYLES[source.verified];
      detail = source.note ?? "Verify in-game — source data may be stale.";
    } else {
      label = `Pending · patch ${source.asOfPatch}`;
      style = STYLES.unverified;
      detail = source.note ?? `Prelaunch pick as of patch ${source.asOfPatch}; not yet re-ranked on ${livePatch}.`;
    }

    return (
      <>
        <span
          title={detail}
          data-testid="patch-status-pill"
          className={`inline-flex cursor-help items-center gap-1 border px-2 py-0.5 text-xs font-medium ${style}`}
        >
          {label}
          <span className="sr-only"> — {detail}</span>
        </span>
        {citationLinks}
      </>
    );
  }

  return (
    <>
      {old && (
        <span
          title={`Written for patch ${source.asOfPatch}; not yet re-checked for ${livePatch}.`}
          className={`inline-flex cursor-help items-center gap-1 border px-2 py-0.5 text-xs font-medium ${STYLES.unverified}`}
        >
          ⚠ Written for {lineLabel(source.asOfPatch)}
        </span>
      )}
      {source.verified !== "confirmed" && !(hideUnverified && source.verified === "unverified") && (
        <span
          title={source.note ?? "Verify in-game — source data may be stale."}
          className={`inline-flex cursor-help items-center gap-1 border px-2 py-0.5 text-xs font-medium ${STYLES[source.verified]}`}
        >
          ⚠ {LABELS[source.verified]}
        </span>
      )}
      {citationLinks}
    </>
  );
}
