import { Detail } from '@/components/shared/Detail'
import { KIND_LABEL, type ChangelogEntry } from '@/data/changelog'

/**
 * Changelog entries on a timeline. `all` is every entry on the page in order: the first one of each date takes the
 * `changes-<date>` anchor, so two entries on one day don't share an id.
 */
export function ChangeList({ entries, all, label }: { entries: ChangelogEntry[]; all: ChangelogEntry[]; label: string }) {
  return (
    <ol data-changelog aria-label={label} className="flex flex-col gap-5 border-l border-line pl-5 sm:pl-7">
      {entries.map((entry) => (
        <li
          key={`${entry.patch}-${entry.date}`}
          id={all.find((e) => e.date === entry.date) === entry ? `changes-${entry.date}` : undefined}
          className="relative scroll-mt-16"
        >
          {/* Square marker on the timeline rule. */}
          <span aria-hidden className="absolute top-2 -left-[25px] size-2 bg-accent sm:-left-[33px]" />
          <div className="flex flex-wrap items-center gap-3">
            <time dateTime={entry.date} className="font-mono text-sm text-ink">
              {entry.date}
            </time>
            <span className="chip border-accent-line text-accent">Patch {entry.patch}</span>
            {entry.patch.startsWith('0.5.') ? <span className="eyebrow">Historical</span> : null}
          </div>
          <ul data-surface="data" className="card mt-3 space-y-2 text-sm leading-relaxed">
            {entry.items.map((item) => (
              <li key={typeof item.text === 'string' ? item.text : item.text.basic} className={item.kind === 'caveat' ? 'text-warn' : 'text-ink-dim'}>
                <span className="eyebrow mr-2">{KIND_LABEL[item.kind]}</span>
                {typeof item.text === 'string' ? item.text : <Detail text={item.text} />}
                {item.source ? (
                  <> <a className="text-accent underline" href={item.source.href}>{item.source.label}</a></>
                ) : null}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  )
}
