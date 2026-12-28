'use client'

import { defenceAxis } from '@poe2/core'
import { DefensePanel } from '@/components/DefensePanel'
import { Headroom } from '@/components/Headroom'
import { DefenceChecklist } from '../DefenceChecklist'
import { DefenceHeadline } from '../DefenceHeadline'
import { WhatIfPanel } from '../WhatIfPanel'
import { Panel } from './Panel'
import type { PanelProps } from './types'

/** Phase D: the headline leads (what kills you first), then resistances and largest hit, and waystone tiers.
 *  Pools, the checklist and the what-if are folded: they restate or explain what is above them (CHAR-16). */
export default function DefenceTab({ analysis: a, analysisOptions }: PanelProps) {
  return (
    <Panel id="defences" title="Defences">
      <DefenceHeadline d={a.defense} axis={defenceAxis(a.assessment, a.defense, a.identity.level)} />
      <DefensePanel d={a.defense} />
      <Headroom defense={a.defense} level={a.identity.level} />
      <DefenceChecklist analysis={a} />
      <WhatIfPanel analysis={a} options={analysisOptions} />
    </Panel>
  )
}
