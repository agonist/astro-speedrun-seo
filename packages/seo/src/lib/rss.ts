import rss, { type RSSFeedItem } from "@astrojs/rss";

export type { RSSFeedItem };

export interface FeedOptions {
  title: string;
  description: string;
  site: string | URL;
  /** RSS <language> value, e.g. "en" or "fr". */
  language: string;
  items: RSSFeedItem[];
}

export function buildFeed(options: FeedOptions): Promise<Response> {
  return rss({
    title: options.title,
    description: options.description,
    site: options.site,
    items: options.items,
    customData: `<language>${options.language}</language>`,
  });
}
