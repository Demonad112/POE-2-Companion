import Link from "next/link";
import { CHECKED_GAME, CHECKED_SOURCES, DATA_STATUS, SHIPPED_RELEASE, STATE_LABEL, type DataStatusRow } from "@/data/dataStatus";
import { Detail } from "@/components/shared/Detail";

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
        <span className="ds-note">Reviewed for {row.contentPatch}. <Detail text={row.note} /></span>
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

/** Home shows a compact summary on phones. The changelog always shows the full module list. */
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
      <dl className="mt-2 grid gap-2 text-sm text-ink-dim" data-testid="release-versions">
        <div>
          <dt className="font-semibold text-ink">Checked game patch</dt>
          <dd>
            <a href={CHECKED_SOURCES.hotfixUrl} className="text-accent underline">{CHECKED_GAME.patch} Hotfix {CHECKED_GAME.hotfix}</a>
            {" · Checked "}<time dateTime={CHECKED_GAME.checkedOn}>{CHECKED_GAME.checkedOn}</time>
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-ink">Shipped data snapshot</dt>
          <dd>{SHIPPED_RELEASE.artifactPatch} · Extracted <time dateTime={SHIPPED_RELEASE.extractedOn}>{SHIPPED_RELEASE.extractedOn}</time></dd>
        </div>
        <div>
          <dt className="font-semibold text-ink">PoB and browser engine</dt>
          <dd>PoB2 {SHIPPED_RELEASE.pobVersion} · {SHIPPED_RELEASE.engineTag}</dd>
        </div>
      </dl>
      <ul className={forceOpen ? "ds-list mt-4 grid" : "ds-list mt-4 hidden sm:grid"} data-testid="data-status-list">
        {DATA_STATUS.map((row) => (
          <Row key={row.id} row={row} />
        ))}
      </ul>
      {forceOpen ? null : (
        <p className="mt-2 text-sm text-ink-dim sm:hidden">
          {DATA_STATUS.find((row) => row.id === "farm")?.state === "archived" ? "Farm is on hold. " : null}
        <Link href="/whats-new" className="text-accent underline underline-offset-2">
          See the list
          </Link>
        </p>
      )}
    </section>
  );
}
