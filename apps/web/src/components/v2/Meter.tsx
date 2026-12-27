'use client'

import type { ReactNode } from 'react'
import { useFirstView } from '@/hooks/useFirstView'
import { Badge } from './Badge'
import { Icon, type IconName } from './Icon'

export type MeterTone = 'fire' | 'cold' | 'lightning' | 'chaos' | 'physical' | 'warn' | 'gold'

export type MeterProps = {
  /** Sentence case: "Fire resistance". */
  label: ReactNode
  /** The current figure ("75", "84%"). */
  value: ReactNode
  /** The cap, shown as "value / cap". */
  cap?: ReactNode
  /** Small note after the value, e.g. "[80% max]". */
  capNote?: ReactNode
  /** Fill width, 0–100 (clamped). */
  percent: number
  tone: MeterTone
  /** 16px icon before the label (damage types on grade cards). */
  icon?: IconName
  /** The lowest of its list: a "Weakest" Badge after the label. The fill keeps its damage colour (CHAR-13). */
  weakest?: boolean
  /** Short of cap: the value becomes a warn Badge "53 / 75 · needs 22% to cap". The fill keeps its damage colour. */
  short?: { needs: ReactNode }
}

export const clampPercent = (p: number): number => (Number.isFinite(p) ? Math.min(100, Math.max(0, p)) : 0)

/** Label, value and a rounded track; the fill grows once on first view. The value text always carries the meaning. */
export function Meter({ label, value, cap, capNote, percent, tone, icon, weakest, short }: MeterProps) {
  const seen = useFirstView<HTMLDivElement>()
  const figure = cap != null ? <>{value} / {cap}</> : value
  return (
    <div className="meter" ref={seen}>
      <span className="meter-label">
        {icon ? <Icon name={icon} size={16} /> : null}
        {label}
        {weakest ? <Badge tone="warn">Weakest</Badge> : null}
      </span>
      {short ? (
        <Badge tone="warn">
          {figure} · needs {short.needs}% to cap
        </Badge>
      ) : (
        <span className="meter-value">
          {figure}
          {capNote != null ? <> <small>{capNote}</small></> : null}
        </span>
      )}
      <span className="meter-track" aria-hidden="true">
        <span className="meter-fill" data-tone={tone} style={{ width: `${clampPercent(percent)}%` }} />
      </span>
    </div>
  )
}

/** Stack of Meter rows (Resistances & Cap). */
export function MeterList({ children }: { children: ReactNode }) {
  return <div className="meter-list">{children}</div>
}
