import Link from "next/link";
import { DATA_STATUS, STATE_LABEL, type DataStatusRow } from "@/data/dataStatus";

/** The non-ready states in list order, as words: "0.5 reference or draft". */
export function restLabel(rows: readonly DataStatusRow[] = DATA_STATUS): string {
  const words = [...new Set(rows.filter((r) => r.state !== "ready").map((r) => STATE_LABEL[r.state].toLowerCase()))];
  if (words.length <= 1) return words[0] ?? "ready too";
  return `${words.slice(0, -1).join(", ")} or ${words[words.length - 1]}`;
}

function Row({ row }: { row: DataStatusRow }) {
  // A quiet line per part: the state as a small toned word (never colour alone), the part, and its note on the line
  // under it. No chip frames and no middle-dot joins, so the panel stays a level below Up next (DESIGN.md).
  const body = (
    <>
      <span className="ds-state" data-state={row.state}>
        {STATE_LABEL[row.state]}
      </span>
      <span className="min-w-0">
        <span className="ds-label">{row.label}</span>
        {row.note ? <span className="ds-note">{row.note}</span> : null}
      </span>
    </>
  );
  return (
    <li>
      {row.href ? (
        <Link href={row.href} className="ds-row">
          {body}
        </Link>
      ) : (
        <div className="ds-row">{body}</div>
      )}
    </li>
  );
}

/**
 * The readiness list: the full list from sm up; phones get the count line and the What's new link. `note` says which data the site runs on.
 * `forceOpen` shows the full list on every width and drops that link, for /whats-new itself (the link would point back to the same page).
 */
export function DataStatusList({
  heading = "What works right now",
  note = null,
  forceOpen = false,
}: {
  heading?: string;
  note?: string | null;
  forceOpen?: boolean;
}) {
  return (
    <section aria-labelledby="data-status-h" className="card" data-surface="data">
      <h2 id="data-status-h" className="text-base text-ink">
        {heading}
      </h2>
      {note ? <p className="mt-1 text-sm text-ink-dim" data-status-note>{note}</p> : null}
      <ul className={forceOpen ? "ds-list mt-4 grid" : "ds-list mt-4 hidden sm:grid"} data-testid="data-status-list">
        {DATA_STATUS.map((row) => (
          <Row key={row.id} row={row} />
        ))}
      </ul>
      {forceOpen ? null : (
        <p className="mt-2 text-sm text-ink-dim sm:hidden">
          {DATA_STATUS.filter((r) => r.state === "ready").length} of {DATA_STATUS.length} parts are fully ready; the rest are {restLabel()}.{" "}
        <Link href="/whats-new" className="text-accent underline underline-offset-2">
            See the list
          </Link>
        </p>
      )}
    </section>
  );
}
