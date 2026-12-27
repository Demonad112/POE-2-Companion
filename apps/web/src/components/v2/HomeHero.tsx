import type { HTMLAttributes, ReactNode } from 'react'
import { BASE_PATH } from '@/lib/basePath'

/**
 * Home opening: the two-line Cinzel title and the motto between gold rules, over the static star map (Home only; the
 * live sky stays behind the page as everywhere). Kept short, so the next step under it is on the first screen.
 */
export function HomeHero({
  line1 = 'Path of Exile 2',
  line2 = 'Endgame Companion',
  motto = 'Stay sane exile',
  className,
  ...rest
}: Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  line1?: ReactNode
  line2?: ReactNode
  motto?: ReactNode
}) {
  return (
    <section {...rest} className={className ? `home-hero ${className}` : 'home-hero'}>
      <div className="home-hero-sky" aria-hidden="true" style={{ backgroundImage: `url(${BASE_PATH}/images/starmap.svg)` }} />
      <h1 className="hero-title">
        <span className="hero-line-1">{line1}</span>
        <span className="hero-line-2">{line2}</span>
      </h1>
      <p className="hero-motto">{motto}</p>
    </section>
  )
}
