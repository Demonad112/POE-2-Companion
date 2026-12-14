'use client'

import { mainMixOf, skillsFromPobCalc } from '@poe2/core'
import { Accordion } from '@/components/shared/Accordion'
import { DamageReview } from '@/components/DamageReview'
import { DpsMatrix } from '@/components/DpsMatrix'
import { useDamageAxis } from '@/lib/useDamageAxis'
import { DamageEstimates, useSkillEstimates } from './DamageEstimates'
import { EngineStatus } from './EngineStatus'
import { Panel } from './Panel'
import type { PanelProps } from './types'

export default function DamageTab({ analysis: a, tiersState, catalogState, outlineInput }: PanelProps) {
  const { axis: damage } = useDamageAxis(a)
  // A poe.ninja code is always the poe.ninja baseline; a PoB2 code under its own or no config gets exact rows only
  // (criterion 4).
  const estimates = useSkillEstimates(outlineInput?.code ?? null, outlineInput?.box === 'pob' && outlineInput.config !== 'ninja')
  // Once PoB's engine has calculated the skills, the card lists each once at PoB's numbers and the "≈ est." list steps
  // aside; the primary panel points at the main skill's est. mix only while that mix is on screen.
  const calcListed = skillsFromPobCalc(a.dps)
  const mixBelow = !calcListed && estimates.status === 'ready' && mainMixOf(estimates.report) !== null
  return (
    <Panel id="damage" title="Damage">
      <DpsMatrix
        dps={a.dps}
        damage={damage}
        estMixBelow={mixBelow}
        pobConfig={a.pobConfig}
        // A code's config is the one its own DPS was computed under; poe.ninja's figure only when PoB agrees with it.
        configApplies={a.source === 'pob-export' || a.reconciliation?.checks.find((c) => c.stat.startsWith('dps:'))?.severity === 'match'}
      />
      <EngineStatus analysis={a} />
      <DamageEstimates estimates={estimates} listSkills={!calcListed} />
      <Accordion
        id="damage-review"
        title="Supports and gear changes for this skill"
        summary={
          a.dps.primary
            ? `Support-gem swaps and damage-mod upgrades for ${a.dps.primary.name}`
            : 'Support-gem swaps and damage-mod upgrades'
        }
        lazy
      >
        <DamageReview
          dps={a.dps}
          model={a.model}
          items={a.items}
          defense={a.defense}
          tiersState={tiersState}
          catalogState={catalogState}
          critTrusted={a.newerLine === null}
          bare
        />
      </Accordion>
    </Panel>
  )
}
