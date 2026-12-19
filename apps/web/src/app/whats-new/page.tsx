import type { Metadata } from 'next'
import { pageMeta } from '@/lib/pageMeta'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataStatusList } from '@/components/home/DataStatusList'
import { CHANGELOG, KIND_LABEL } from '@/data/changelog'
import { Detail } from '@/components/shared/Detail'

export const metadata: Metadata = pageMeta('What’s new', 'Every app change and data regeneration, newest first, with what was not checked against the current patch.')

/** Newest first by date; entries on the same date keep their file order. */
const entries = CHANGELOG.map((entry, i) => ({ entry, i }))
  .sort((a, b) => b.entry.date.localeCompare(a.entry.date) || a.i - b.i)
  .map(({ entry }) => entry)

export default function WhatsNewPage() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Changelog"
        title="What’s"
        accent="new"
        description="Release guidance followed by earlier app and data changes."
      />

      <DataStatusList heading="What works right now" forceOpen />

      <ol aria-label="Changes, newest first" className="flex flex-col gap-5 border-l border-line pl-5 sm:pl-7">
        {entries.map((entry) => (
          <li key={`${entry.patch}-${entry.date}`} id={`changes-${entry.date}`} className="relative">
            {/* Square marker on the timeline rule. */}
            <span aria-hidden className="absolute top-2 -left-[25px] size-2 bg-accent sm:-left-[33px]" />
            <div className="flex flex-wrap items-center gap-3">
              <time dateTime={entry.date} className="font-mono text-sm text-ink">
                {entry.date}
              </time>
              <span className="chip border-accent-line text-accent">Patch {entry.patch}</span>
              {entry.patch.startsWith("0.5.") ? <span className="eyebrow">Historical</span> : null}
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
    </div>
  )
}
