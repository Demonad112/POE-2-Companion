import { Fragment, type ReactNode } from 'react'
import Link from 'next/link'

/**
 * C14: the grade cards' jargon ("rubric", "EHP", "max … hit") links to where About the data explains it, so each term
 * is explained where a player first meets it. Any other text passes through as it is.
 */
const TERMS: { re: RegExp; href: string }[] = [
  { re: /\brubric\b/, href: '/methodology#grade' },
  { re: /\bEHP\b/, href: '/methodology#ehp' },
  { re: /\bmax (?:[a-z]+ )?hit\b/, href: '/methodology#largest-hit' },
]

export function termLinks(text: string): ReactNode {
  const parts: ReactNode[] = []
  let rest = text
  for (;;) {
    let first: { index: number; match: string; href: string } | null = null
    for (const t of TERMS) {
      const m = t.re.exec(rest)
      if (m && (first === null || m.index < first.index)) first = { index: m.index, match: m[0], href: t.href }
    }
    if (!first) break
    if (first.index) parts.push(rest.slice(0, first.index))
    parts.push(
      <Link key={parts.length} href={first.href} className="underline decoration-dotted underline-offset-2">
        {first.match}
      </Link>,
    )
    rest = rest.slice(first.index + first.match.length)
  }
  if (rest) parts.push(rest)
  return parts.length === 1 && typeof parts[0] === 'string' ? parts[0] : <>{parts.map((p, i) => <Fragment key={i}>{p}</Fragment>)}</>
}
