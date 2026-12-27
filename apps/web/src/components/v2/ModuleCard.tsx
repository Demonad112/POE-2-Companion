import { Children, type AnchorHTMLAttributes, type ReactNode } from 'react'
import Link from '@/components/shared/Link'
import { Icon, type IconName } from './Icon'

export type ModuleFigure = 'campaign' | 'checklist' | 'character' | 'atlas' | 'dashboard'

/** One constellation per tool, so the cards can be told apart by shape: a road, a check mark, a shield, a closed loop. */
const STARS: Record<Exclude<ModuleFigure, 'atlas'>, readonly (readonly [number, number])[]> = {
  campaign: [[28, 104], [52, 72], [78, 88], [100, 50], [126, 62], [148, 26]],
  checklist: [[66, 66], [88, 92], [112, 62], [144, 24]],
  character: [[76, 30], [108, 18], [140, 30], [136, 76], [108, 108], [80, 76], [76, 30]],
  dashboard: [[84, 36], [122, 26], [146, 58], [124, 92], [86, 82], [84, 36]],
}

/** The Atlas keeps a compass rose of its own. */
function AtlasRose() {
  return (
    <>
      <g stroke="var(--accent)">
        <circle cx="116" cy="56" r="40" strokeOpacity=".4" />
        <circle cx="116" cy="56" r="30" strokeOpacity=".25" />
        <circle cx="116" cy="56" r="9" strokeOpacity=".4" />
        <path d="M116 6v100M66 56h100M81 21l70 70M151 21l-70 70" strokeOpacity=".22" />
      </g>
      <path d="M116 20l6 30 30 6-30 6-6 30-6-30-30-6 30-6z" fill="var(--accent)" fillOpacity=".75" />
    </>
  )
}

function Constellation({ stars }: { stars: readonly (readonly [number, number])[] }) {
  return (
    <>
      <path d={`M${stars.map(([x, y]) => `${x} ${y}`).join(' ')}`} stroke="var(--accent)" strokeOpacity=".45" />
      <g fill="var(--accent)">
        {stars.map(([x, y], i) =>
          i % 2 === 0 ? (
            <path key={i} d={`M${x} ${y - 6}q0 6 6 6-6 0-6 6 0-6-6-6 6 0 6-6Z`} />
          ) : (
            <circle key={i} cx={x} cy={y} r="2.4" />
          ),
        )}
      </g>
    </>
  )
}

/** The faint figure in a module card's corner. */
function ModuleDeco({ figure }: { figure: ModuleFigure }) {
  return (
    <svg className="module-deco" viewBox="0 0 170 140" fill="none" aria-hidden="true" data-figure={figure}>
      {figure === 'atlas' ? <AtlasRose /> : <Constellation stars={STARS[figure]} />}
    </svg>
  )
}

export type ModuleCardProps = {
  icon: IconName
  /** The tool's own drawing in the corner. */
  figure: ModuleFigure
  title: ReactNode
  /** One line, at most ~60 characters. */
  desc: ReactNode
  /** A count with its noun ("13 saved"). */
  count: ReactNode
  href: string
  /** The verb on the card's foot ("Open checklist"). */
  action?: string
  /** View-transition name on the title, matching the tool page's PageHeader `data-vt`. */
  vt?: string
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'title' | 'children'>

/**
 * Home launcher for a tool. The whole card is the link; its foot says what the tap does. Other anchor
 * attributes (`data-pulse`, `data-linkable`) pass through to the link.
 */
export function ModuleCard({ icon, figure, title, desc, count, href, action = 'Open', vt, className, ...rest }: ModuleCardProps) {
  return (
    <Link {...rest} className={className ? `module-card ${className}` : 'module-card'} href={href}>
      <ModuleDeco figure={figure} />
      <span className="module-icon">
        <Icon name={icon} />
      </span>
      <h2 data-vt={vt} className="module-title">
        {title}
      </h2>
      <p className="module-desc">{desc}</p>
      <div className="module-foot">
        <span className="count">{count}</span>
        <span className="module-launch">
          {action} <span aria-hidden="true">→</span>
        </span>
      </div>
    </Link>
  )
}

/**
 * The tool cards in a row. Columns come from the CSS (`--cols`); `--n` gives the desktop column count, so a row with a
 * card fewer (Home while Farm is on hold) still fills its width.
 */
export function ModuleGrid({ children }: { children: ReactNode }) {
  return (
    <div className="module-grid" style={{ ['--n' as string]: Children.count(children) }}>
      {children}
    </div>
  )
}
