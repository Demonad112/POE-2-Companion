'use client'

import { defenceAxis } from '@poe2/core'
import { DefensePanel } from '@/components/DefensePanel'
import { Headroom } from '@/components/Headroom'
import { DefenceChecklist } from '../DefenceChecklist'
import { DefenceHeadline } from '../DefenceHeadline'
import { WhatIfPanel } from '../WhatIfPanel'
import { Panel } from './Panel'
import type { PanelProps } from './types'

/** Phase D: the headline leads (what kills you first), then resistances and largest hit, pools, waystone tiers. */
export default function DefenceTab({ analysis: a, analysisOptions }: PanelProps) {
  return (
    <Panel id="defences" title="Defences">
      <DefenceHeadline d={a.defense} axis={defenceAxis(a.assessment, a.defense, a.identity.level)} />
      <DefensePanel d={a.defense} />
      <Headroom defense={a.defense} level={a.identity.level} />
      <section data-surface="data" className="card" aria-label="Full checklist">
        <DefenceChecklist analysis={a} />
      </section>
      <WhatIfPanel analysis={a} options={analysisOptions} />
    </Panel>
  )
}
