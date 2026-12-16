import { BASE_PATH } from '@/lib/basePath'

/** The 17 duotone icons in public/icons/v2 (design system Icons set). */
export const ICON_NAMES = [
  'defence', 'gear', 'damage',
  'physical', 'elemental', 'chaos',
  'avoid', 'absorb', 'breaks',
  'holding-up', 'gaps',
  'share', 'search',
  'map', 'cog', 'atlas', 'coins',
] as const
export type IconName = (typeof ICON_NAMES)[number]

/** 16 in meters and buttons, 20 inline, 28 in tiles and medallions, 32 in callouts. */
export type IconSize = 16 | 20 | 28 | 32

const SIZE_CLASS: Record<IconSize, string> = { 16: 'icon icon-sm', 20: 'icon', 28: 'icon icon-lg', 32: 'icon' }

/** URL of an icon, under the GitHub Pages basePath when there is one. */
export const iconUrl = (name: IconName): string => `${BASE_PATH}/icons/v2/${name}.svg`

/**
 * One duotone icon as an `<img>` (the files don't take currentColor, so they are never inlined or recoloured).
 * Decorative by default (`alt=""`): next to a word the word says it; alone in a button, label the button.
 * Inside a v2 container (medallion, callout, hit step, module tile, avatar) the container sets the drawn size.
 */
export function Icon({ name, size = 20, alt = '', className }: { name: IconName; size?: IconSize; alt?: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static SVGs from public/, already optimised; next/image adds nothing in a static export
    <img
      src={iconUrl(name)}
      alt={alt}
      width={size}
      height={size}
      className={className ? `${SIZE_CLASS[size]} ${className}` : SIZE_CLASS[size]}
      style={size === 32 ? { width: 32, height: 32 } : undefined}
    />
  )
}
