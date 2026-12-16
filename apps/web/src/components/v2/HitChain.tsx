import { Fragment, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export type HitStep = { icon: IconName; text: ReactNode; accent?: boolean }

/**
 * Chip row explaining a max-hit figure (Avoid → Absorb → Breaks at). Renders 1–3 steps; a step with no data behind
 * it is simply not passed. The last step is accented unless a step says otherwise.
 */
export function HitChain({ steps }: { steps: readonly HitStep[] }) {
  const shown = steps.slice(0, 3)
  if (shown.length === 0) return null
  return (
    <div className="hit-chain">
      {shown.map((s, i) => (
        <Fragment key={i}>
          {i > 0 ? (
            <span className="hit-arrow" aria-hidden="true">
              →
            </span>
          ) : null}
          <span className="hit-step" data-tone={(s.accent ?? i === shown.length - 1) ? 'accent' : undefined}>
            <Icon name={s.icon} />
            {s.text}
          </span>
        </Fragment>
      ))}
    </div>
  )
}
