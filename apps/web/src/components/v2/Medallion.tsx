import { Icon } from './Icon'

export type MedallionIcon = 'defence' | 'gear' | 'damage'

/** Diamond badge naming a GradeCard's category; it straddles the card's top edge. Decorative: the eyebrow says it. */
export function Medallion({ icon }: { icon: MedallionIcon }) {
  return (
    <span className="medallion" aria-hidden="true">
      <Icon name={icon} />
    </span>
  )
}
