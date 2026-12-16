/**
 * Holding up / Gaps (Gilded Atlas v2): core's strengths and weaknesses as two callouts. Critical gaps come first and
 * carry a "critical" badge, so the tone is never the only signal.
 */

import type { BuildAssessment } from '@poe2/core'
import { Badge, Callout, CalloutList, V2Card } from '@/components/v2'

export function HoldingUp({ assessment }: { assessment: Pick<BuildAssessment, 'strengths' | 'weaknesses'> }) {
  const critical = assessment.weaknesses.filter((w) => w.severity === 'critical')
  const warnings = assessment.weaknesses.filter((w) => w.severity === 'warning')
  const gaps = [...critical, ...warnings]
  return (
    <V2Card title="Holding up / Gaps" data-testid="holding-up-gaps">
      <CalloutList>
        <Callout tone="good" title="Holding up" data-holding-up>
          {assessment.strengths.length ? (
            <ul className="callout-items">
              {assessment.strengths.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          ) : (
            <p>Nothing stands out yet.</p>
          )}
        </Callout>
        <Callout tone="warn" title="Gaps" data-gaps>
          {gaps.length ? (
            <ul className="callout-items">
              {gaps.map((w) => (
                <li key={w.text}>
                  {w.text}
                  {w.severity === 'critical' ? (
                    <>
                      {' '}
                      <Badge tone="warn">critical</Badge>
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p>No gaps found.</p>
          )}
        </Callout>
      </CalloutList>
    </V2Card>
  )
}
