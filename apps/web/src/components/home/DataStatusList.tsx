import Link from "next/link";
import { DATA_STATUS, STATE_LABEL, type DataStatusRow } from "@/data/dataStatus";

function Row({ row }: { row: DataStatusRow }) {
  const body = (
    <>
      <span className="chip shrink-0 border-accent-line text-accent" data-state={row.state}>
        {STATE_LABEL[row.state]}
      </span>
      <span className="min-w-0">
        <span className="text-ink">{row.label}</span>
        {row.note ? <span className="hidden text-ink-dim sm:inline"> · {row.note}</span> : null}
      </span>
    </>
  );
  return (
    <li>
      {row.href ? (
        <Link href={row.href} className="flex items-baseline gap-3 py-1.5 hover:text-accent">
          {body}
        </Link>
      ) : (
        <div className="flex items-baseline gap-3 py-1.5">{body}</div>
      )}
    </li>
  );
}

/** The readiness list: the full list from sm up; phones get the count line and the What's new link. `note` says which data the site runs on. */
export function DataStatusList({ heading = "What works right now", note = null }: { heading?: string; note?: string | null }) {
  return (
    <section aria-labelledby="data-status-h" className="card" data-surface="data">
      <h2 id="data-status-h" className="text-base text-ink">
        {heading}
      </h2>
      {note ? <p className="mt-1 text-sm text-ink-dim" data-status-note>{note}</p> : null}
      <ul className="mt-3 hidden text-sm sm:block">
        {DATA_STATUS.map((row) => (
          <Row key={row.id} row={row} />
        ))}
      </ul>
      <p className="mt-2 text-sm text-ink-dim sm:hidden">
        {DATA_STATUS.filter((r) => r.state === "ready").length} of {DATA_STATUS.length} parts are fully ready; the rest are limited, pending or
        0.5 reference.{" "}
        <Link href="/whats-new" className="text-accent underline underline-offset-2">
          See the list
        </Link>
      </p>
    </section>
  );
}
