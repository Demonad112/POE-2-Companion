import { claimImportFocus } from '@/lib/focus'
import type { HTMLAttributes, ReactNode } from 'react'
import { BASE_PATH } from '@/lib/basePath'
import { Icon, type IconName } from './Icon'

/**
 * Character page header shell: the ornate frame with the avatar medallion, the name in gold, a meta line, the actions
 * and the sub-tabs, over the static star map on the right. Once per character page; no data in the banner.
 * `tabs` is rendered as given: an element with `className="subtabs"` (links with `aria-current="page"`, or a WAI-ARIA
 * tablist whose `role="tab"` items use `aria-selected`).
 */
export function CharBanner({
  name,
  meta,
  actions,
  tabs,
  avatar = 'defence',
  className,
  ...rest
}: Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  name: ReactNode
  meta?: ReactNode
  actions?: ReactNode
  tabs?: ReactNode
  avatar?: IconName
}) {
  return (
    <section {...rest} className={className ? `char-banner ${className}` : 'char-banner'}>
      <span className="cb-corner-b" aria-hidden="true" />
      <div className="cb-sky" aria-hidden="true" style={{ backgroundImage: `url(${BASE_PATH}/images/starmap.svg)` }} />
      <div className="cb-head">
        <div className="cb-avatar" aria-hidden="true">
          <Icon name={avatar} />
        </div>
        <div>
          <h1 className="cb-title" tabIndex={-1} ref={claimImportFocus}>{name}</h1>
          {meta != null ? <p className="cb-meta">{meta}</p> : null}
        </div>
        {actions != null ? <div className="cb-actions">{actions}</div> : null}
      </div>
      {tabs ?? null}
    </section>
  )
}
