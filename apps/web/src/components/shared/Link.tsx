import NextLink from 'next/link'
import type { ComponentProps } from 'react'

/**
 * next/link without prefetching. By default every link on screen loads its page's data and scripts, about 280 kB on
 * Home before anything was tapped, on phones that may be metered.
 */
export default function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />
}
