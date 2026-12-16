import type { HTMLAttributes, ReactNode } from 'react'
import { Medallion, type MedallionIcon } from './Medallion'

type Props = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  icon: MedallionIcon
  /** The category word, shown in small caps: "Defence". */
  category: string
  /** What follows the dot in the eyebrow: "Grade A (84%)". */
  grade: ReactNode
  /** The one figure the card leads with, unit in words. */
  headline: ReactNode
  /** Shown right under the headline, before the meta lines (e.g. a SplitBar). */
  chart?: ReactNode
  /** One or two meta lines (body-sm, ink-mute; wrap values in <b>, problems in <span className="warn">). */
  meta?: ReactNode[]
  /** Optional footer: mini meters (in a GradeTrio), a SplitBar or a Badge. Left out entirely when not given. */
  foot?: ReactNode
  /** false: the footer sits under the meta without the dividing rule (a lone Badge). */
  footRule?: boolean
}

/** Summary card for one area of a character: medallion, eyebrow, headline, meta lines and an optional footer. */
export function GradeCard({ icon, category, grade, headline, chart, meta, foot, footRule = true, className, ...rest }: Props) {
  return (
    <article {...rest} className={className ? `grade-card ${className}` : 'grade-card'}>
      <Medallion icon={icon} />
      <p className="grade-eyebrow">
        <span className="caps">{category}</span> · {grade}
      </p>
      <h3 className="grade-headline">{headline}</h3>
      {chart != null ? <div style={{ marginTop: 14 }}>{chart}</div> : null}
      {meta?.map((line, i) => (
        <p key={i} className="grade-meta">
          {line}
        </p>
      ))}
      {foot != null ? footRule ? <div className="grade-foot">{foot}</div> : <div style={{ margin: '14px 0 0' }}>{foot}</div> : null}
    </article>
  )
}

/** Three mini Meters side by side in a GradeCard footer (one column on phones and narrow cards). */
export function GradeTrio({ children }: { children: ReactNode }) {
  return <div className="grade-trio">{children}</div>
}
