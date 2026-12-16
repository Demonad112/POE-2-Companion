'use client'

/**
 * "Next 3 steps": the one advice list on the Overview (a v2 StepList, the first row highlighted). Each step is a plain sentence with Details
 * (the tab behind it) and Find on trade. A resistance step gets a prefilled trade2 search; any other opens /trade.
 * "Show all (n)" opens every finding in place.
 */

import { useState, type ReactNode } from 'react'
import type { NextStep, RecommendationReport } from '@poe2/core'
import { BASE_PATH } from '@/lib/basePath'
import { TRADE_LEAGUE } from '@/lib/constants'
import { useTradeMap } from './TopFixes'
import { findingForStep, stepAnchor, tradeLinkFor } from './topFixesData'
import { Badge, StepList } from '@/components/v2'

/** B3: the step's cost from core (`NextStep.cost`, read from the finding's `cost.kind`). No chip when it is unknown. */
const COST_CHIP: Record<NonNullable<NextStep['cost']>, string> = { free: 'Free', passive: 'Passive', gear: 'Gear', currency: 'Currency' }

export function NextSteps({
  steps,
  report,
  league,
  all,
  expand = false,
  pending = false,
}: {
  steps: NextStep[]
  report: RecommendationReport
  league?: string | null
  /** The full findings list, shown in place under "Show all (n)". */
  all?: ReactNode
  /** A link to `#findings` asks for the list to be open. */
  expand?: boolean
  /** The steps wait on the full analysis, the gear grade and the damage figure: hold their place. */
  pending?: boolean
}) {
  const [shown, setShown] = useState(false)
  const open = shown || expand
  const total = report.recommendations.length
  const findings = steps.map((s) => findingForStep(s, report))
  const map = useTradeMap(!pending && findings.some((f) => f !== null))
  const tradeLeague = league || TRADE_LEAGUE
  const title = steps.length === 1 ? 'Next step' : `Next ${steps.length || 3} steps`

  return (
    <section className="v2-card min-w-0" aria-labelledby="next-steps-title" data-next-steps {...(pending ? { 'aria-busy': true, 'data-pending': true } : {})}>
      <div className="v2-card-title">
        <h2 id="next-steps-title">{pending ? 'Next 3 steps' : title}</h2>
      </div>
      {pending ? (
        <div className="skeleton" style={{ height: 'min(300px, 56vw + 100px)' }} />
      ) : (
        <StepList
          steps={steps.map((s, i) => {
            const f = findings[i]!
            const details = stepAnchor(s)
            const trade = f && map ? tradeLinkFor(f, map, tradeLeague) : null
            return {
              title: s.text,
              rowProps: { 'data-step-area': s.area },
              badges: s.cost
                ? [
                    <Badge key="cost" data-cost={s.cost}>
                      Cost: {COST_CHIP[s.cost]}
                    </Badge>,
                  ]
                : undefined,
              action: details ? (
                <span className="step-actions">
                  <a href={details} className="btn btn-quiet btn-sm" aria-label={`Details: ${s.text}`}>
                    Details
                  </a>
                  <a
                    href={trade ?? `${BASE_PATH}/trade/`}
                    {...(trade ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className="btn btn-secondary btn-sm"
                    aria-label={`Find on trade: step ${i + 1}`}
                    data-trade={trade ? 'search' : 'page'}
                  >
                    Find on trade
                  </a>
                </span>
              ) : undefined,
            }
          })}
        />
      )}
      {!pending && all && total > 0 ? (
        <div className="mt-3">
          <button type="button" className="btn btn-ghost btn-sm" aria-expanded={open} aria-controls="findings" onClick={() => setShown(!open)}>
            {open ? 'Show fewer' : `Show all (${total})`}
          </button>
          {open ? (
            <div id="findings" className="mt-3">
              {all}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
