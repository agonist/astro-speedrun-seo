import rss, { type RSSFeedItem } from "@astrojs/rss"

export type { RSSFeedItem }

export interface FeedOptions {
  title: string
  description: string
  /** Channel link; use the locale's home URL for localized feeds. */
  site: string | URL
  /** RSS <language> value, e.g. "en" or "fr". */
  language: string
  /** Absolute URL of the feed itself, emitted as <atom:link rel="self">. */
  feedUrl?: string
  items: RSSFeedItem[]
}

export function buildFeed(options: FeedOptions): Promise<Response> {
  const selfLink = options.feedUrl
    ? `<atom:link href="${options.feedUrl}" rel="self" type="application/rss+xml"/>`
    : ""
  return rss({
    title: options.title,
    description: options.description,
    site: options.site,
    items: options.items,
    xmlns: options.feedUrl
      ? { atom: "http://www.w3.org/2005/Atom" }
      : undefined,
    customData: `<language>${options.language}</language>${selfLink}`,
  })
}
