import { Detail } from '@/components/shared/Detail'
import { CHANGELOG, KIND_LABEL } from '@/data/changelog'

/** The header menu's what-changed list. It scrolls, so keyboard users need to reach it (axe scrollable-region-focusable). */
export default function MenuChanges() {
  return (
    <ol tabIndex={0} aria-label="What changed, newest first" className="mt-2 max-h-72 space-y-3 overflow-y-auto">
      {CHANGELOG.map((entry) => (
        <li key={`${entry.patch}-${entry.date}`}>
          <div className="font-mono text-xs text-ink-dim">
            Patch {entry.patch} · {entry.date}{entry.patch.startsWith("0.5.") ? " · Historical" : ""}
          </div>
          <ul className="mt-1 space-y-1 text-xs">
            {entry.items.map((item) => (
              <li key={typeof item.text === 'string' ? item.text : item.text.basic} className={item.kind === 'caveat' ? 'text-warn' : 'text-ink-dim'}>
                <span className="eyebrow mr-1.5">{KIND_LABEL[item.kind]}</span>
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
