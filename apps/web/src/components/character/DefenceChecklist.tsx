'use client'

/**
 * The full defences checklist: resistances against cap, the one-shot ratio and
 * freeze, shock and ignite exposure. Restates figures already on the page;
 * a check the data cannot settle reads "Unknown", never a pass. Folded in the
 * Defence tab.
 */

import type { Analysis } from '@poe2/core'
import { STATUS_LABEL, defenceChecklist, type CheckStatus } from '@/lib/defenceChecklist'
import { Tag } from '../ui'
import { Accordion } from '../shared/Accordion'

const TONE: Record<CheckStatus, 'good' | 'warn' | 'danger' | 'default'> = { pass: 'good', warn: 'warn', fail: 'danger', unknown: 'default' }

export function DefenceChecklist({ analysis }: { analysis: Analysis }) {
  const checks = defenceChecklist(analysis)
  return (
    <Accordion id="defence-checklist-disclosure" title="Full checklist" summary="Resistances, largest hit, freeze, shock and ignite">
      <ul className="space-y-2" id="defence-checklist" aria-label="Defences checklist">
        {checks.map((c) => (
          <li key={c.id} className="flex items-start gap-3 text-sm" data-check={c.id} data-status={c.status}>
            <span className="mt-0.5 w-20 shrink-0">
              <Tag tone={TONE[c.status]}>{STATUS_LABEL[c.status]}</Tag>
            </span>
            <span className="min-w-0">
              <span className="label-field">{c.label}</span>
              <span className="text-ink-dim"> · {c.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </Accordion>
  )
}
