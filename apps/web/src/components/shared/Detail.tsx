'use client'

import type { ReactNode } from 'react'
import { Segmented } from './controls'
import { pickDetail, setDetailMode, useDetailMode, type DetailMode, type DetailText } from '@/lib/detailMode'

/** One guide text, in the reader's Basic/Pro mode. Pass `text` (a data row) or `basic` and `pro` nodes. */
export function Detail(props: { text: DetailText } | { basic: ReactNode; pro?: ReactNode }) {
  const mode = useDetailMode()
  if ('text' in props) return <>{pickDetail(props.text, mode)}</>
  return <>{mode === 'pro' && props.pro != null ? props.pro : props.basic}</>
}

/** Shown in Pro mode only (an extra note, a table of numbers). */
export function ProOnly({ children }: { children: ReactNode }) {
  return useDetailMode() === 'pro' ? <>{children}</> : null
}

const OPTIONS = [
  { value: 'basic', label: 'Basic' },
  { value: 'pro', label: 'Pro' },
] as const

/** The Basic / Pro switch (44px cells). Every copy shares one stored choice. */
export function DetailToggle({ className = '' }: { className?: string }) {
  const mode = useDetailMode()
  return (
    <Segmented<DetailMode>
      kind="toggle"
      label="Guide detail"
      options={OPTIONS}
      value={mode}
      onChange={setDetailMode}
      className={className}
    />
  )
}
