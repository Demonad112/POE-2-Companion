'use client'

/**
 * The Overview's figure cards (Gilded Atlas v2): Resistances & Cap, Max Effective Hit Taken and the main skill's
 * damage split. Read straight off the analysis; a figure the data doesn't have reads "unknown" or drops out.
 */

import { headlineDps, type Analysis, type DamageType } from '@poe2/core'
import { HitChain, Meter, MeterList, SplitBar, V2Card, type HitStep, type MeterTone } from '@/components/v2'
import { cap } from './dmg'

const whole = (n: number): string => Math.round(n).toLocaleString()
const RES_TYPES = ['fire', 'cold', 'lightning', 'chaos'] as const

/** Each resistance against its cap; one short of it carries the warn badge "53 / 75 · needs 22% to cap". */
export function ResistanceCard({ analysis }: { analysis: Analysis }) {
  const { resistances } = analysis.defense
  return (
    <V2Card title="Resistances & Cap" data-testid="resistances">
      <MeterList>
        {RES_TYPES.map((type) => {
          const r = resistances.find((x) => x.type === type)
          const known = r?.value != null && r.max != null
          if (!known) return <Meter key={type} label={`${cap(type)} resistance`} value="unknown" percent={0} tone={type} />
          const short = r.underCap != null && r.underCap > 0 ? { needs: r.underCap } : undefined
          return (
            <Meter
              key={type}
              label={`${cap(type)} resistance`}
              value={r.value}
              cap={r.max}
              percent={r.max! > 0 ? (Math.max(0, r.value!) / r.max!) * 100 : 0}
              tone={type}
              short={short}
            />
          )
        })}
      </MeterList>
    </V2Card>
  )
}

/**
 * The largest hit of each type you survive, the smallest first in the chain: Evade (when the code reports an evade
 * chance) → Breaks at. There is no "absorb" figure in core, so that step is left out.
 */
export function MaxHitCard({ analysis }: { analysis: Analysis }) {
  const { defense } = analysis
  const hits = defense.maxHits.filter((h) => h.value > 0)
  if (!hits.length) return null
  const top = Math.max(...hits.map((h) => h.value))
  const chain: HitStep[] = [
    ...(defense.evadeChance !== null && defense.evadeChance > 0 ? [{ icon: 'avoid' as const, text: `Evade ${Math.round(defense.evadeChance)}%` }] : []),
    ...(defense.lowestMaximumHit !== null && defense.lowestMaximumHit > 0 ? [{ icon: 'breaks' as const, text: `Breaks at ${whole(defense.lowestMaximumHit)}` }] : []),
  ]
  return (
    <V2Card title="Max Effective Hit Taken" aside={<HitChain steps={chain} />} data-testid="max-hits">
      <MeterList>
        {hits.map((h) => (
          <Meter key={h.type} label={`${cap(h.type)} max hit`} value={whole(h.value)} percent={(h.value / top) * 100} tone={h.type as MeterTone} weakest={h.isLowest && hits.length > 1} />
        ))}
      </MeterList>
    </V2Card>
  )
}

/** The main skill's hit split by damage type, with its DPS at the right of the legend. */
export function DamageSplitCard({ analysis }: { analysis: Analysis }) {
  const skill = analysis.dps.primary
  const headline = headlineDps(skill)
  if (!skill || !skill.damageSplit.length) return null
  return (
    <V2Card title={`${skill.name} Damage Split`} data-testid="damage-split">
      <SplitBar parts={skill.damageSplit.map((p) => ({ type: p.type as DamageType, percent: p.percent }))} total={headline ? `${whole(headline.value)} DPS` : undefined} />
    </V2Card>
  )
}
