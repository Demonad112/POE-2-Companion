import { Fragment, type HTMLAttributes, type LiHTMLAttributes, type ReactNode } from 'react'

export type Step = {
  /** The action, sentence case. */
  title: ReactNode
  /** One reason (body-sm). */
  desc?: ReactNode
  /** Cost and payoff Badges, shown under the text. */
  badges?: ReactNode[]
  /** One action (a Button or link); must render a button or anchor, not a div. */
  action?: ReactNode
  /** Attributes for the row's `<li>` (hooks such as `data-step-area`). */
  rowProps?: LiHTMLAttributes<HTMLLIElement> & { [k: `data-${string}`]: string | undefined }
}

/** One numbered row of a StepList. `current` highlights it (the first row). */
export function StepCard({ n, current, title, desc, badges, action, rowProps }: Step & { n: number; current?: boolean }) {
  return (
    <li {...rowProps} className="step-card" data-current={current ? '' : undefined}>
      <span className="step-num" aria-hidden="true">{n}</span>
      <div>
        <p className="step-title">{title}</p>
        {desc != null ? <p className="step-desc">{desc}</p> : null}
      </div>
      {badges && badges.length > 0 ? (
        <div className="step-meta">
          {badges.map((b, i) => (
            <Fragment key={i}>{b}</Fragment>
          ))}
        </div>
      ) : null}
      {action ?? null}
    </li>
  )
}

/** The next things to do, in order: at most three, the first one highlighted. */
export function StepList({ steps, className, ...rest }: Omit<HTMLAttributes<HTMLOListElement>, 'children'> & { steps: readonly Step[] }) {
  return (
    <ol {...rest} className={className ? `step-list ${className}` : 'step-list'}>
      {steps.slice(0, 3).map((s, i) => (
        <StepCard key={i} n={i + 1} current={i === 0} {...s} />
      ))}
    </ol>
  )
}
