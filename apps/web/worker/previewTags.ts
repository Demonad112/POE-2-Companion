import type { PreviewTags } from './shares'

/**
 * A character page with the share card's tags (F11) set: `<title>`, `description`, `og:title|description|url`,
 * `twitter:title|description`. HTMLRewriter escapes text and attribute values, so the raw preview text is safe here.
 * Everything else in the page, including the image tags, is left as built.
 */
export function rewriteTags(page: Response, t: PreviewTags): Response {
  const content = (value: string) => ({ element: (e: Element) => void e.setAttribute('content', value) })
  return new HTMLRewriter()
    .on('title', { element: (e) => void e.setInnerContent(t.title) })
    .on('meta[name="description"]', content(t.description))
    .on('meta[property="og:title"]', content(t.title))
    .on('meta[property="og:description"]', content(t.description))
    .on('meta[property="og:url"]', content(t.url))
    .on('meta[name="twitter:title"]', content(t.title))
    .on('meta[name="twitter:description"]', content(t.description))
    .transform(page)
}
