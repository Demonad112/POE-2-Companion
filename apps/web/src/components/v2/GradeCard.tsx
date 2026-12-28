'use client'

import { useId, useState, type HTMLAttributes, type ReactNode } from 'react'
import { GradeMark } from './GradeMark'
import { Icon } from './Icon'

type Props = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  icon: 'defence' | 'gear' | 'damage'
  /** The category word, shown in small caps: "Defence". */
  category: string
  /** The letter in the grade mark; null when not graded. */
  letter: string | null
  /** What qualifies the grade, after the category: "endgame scale". Never a score or a count (CHAR-12). */
  scale?: string
  /** The one figure the card leads with, unit in words. */
  headline: ReactNode
  /** Shown first under the headline (e.g. a SplitBar). */
  chart?: ReactNode
  /** Meta lines (body-sm, ink-mute; wrap values in <b>, problems in <span className="warn">). */
  meta?: ReactNode[]
  /** Optional footer: mini meters (in a GradeTrio), a SplitBar or a Badge. Left out entirely when not given. */
  foot?: ReactNode
  /** false: the footer sits under the meta without the dividing rule (a lone Badge). */
  footRule?: boolean
  /** Phones fold what is under the headline, so three grades fit one screen; true keeps it open (a Retry button). */
  open?: boolean
}

/** Summary card for one area of a character: the grade mark, its category and headline, then the working. */
export function GradeCard({ icon, category, letter, scale, headline, chart, meta, foot, footRule = true, open = false, className, ...rest }: Props) {
  const [shown, setShown] = useState(false)
  const id = useId()
  const more = chart != null || !!meta?.length || foot != null
  return (
    <article {...rest} className={className ? `grade-card ${className}` : 'grade-card'}>
      <div className="grade-lead">
        <GradeMark letter={letter} size="lg" label={`${category} grade`} />
        <div>
          <p className="grade-eyebrow">
            <Icon name={icon} size={16} />
            <span className="caps">{category}</span>
            {scale ? <> · {scale}</> : null}
          </p>
          <h3 className="grade-headline">{headline}</h3>
        </div>
        {more && !open ? (
          <button type="button" className="grade-toggle" aria-expanded={shown} aria-controls={id} aria-label={`${category} grade details`} onClick={() => setShown(!shown)}>
            <span aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {more ? (
        <div id={id} className="grade-body" data-folded={shown || open ? undefined : ''}>
          {chart ?? null}
          {meta?.map((line, i) => (
            <p key={i} className="grade-meta">
              {line}
            </p>
          ))}
          {foot != null ? footRule ? <div className="grade-foot">{foot}</div> : foot : null}
        </div>
      ) : null}
    </article>
  )
}

/** Three mini Meters side by side in a GradeCard footer (one column on phones and narrow cards). */
export function GradeTrio({ children }: { children: ReactNode }) {
  return <div className="grade-trio">{children}</div>
}
