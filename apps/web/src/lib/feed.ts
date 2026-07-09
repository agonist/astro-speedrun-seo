import type { APIContext } from "astro"
import { buildFeed } from "@workspace/seo/lib/rss"
import { localePath, rssPath, useTranslations, type Locale } from "../i18n"
import { SITE } from "../site.config"
import { getPosts, parseId } from "./content"

/** Per-locale RSS feed, shared by the /rss.xml and /<locale>/rss.xml routes. */
export async function localeFeed(
  locale: Locale,
  context: APIContext
): Promise<Response> {
  const site = context.site ?? SITE.url
  const t = useTranslations(locale)
  const posts = await getPosts(locale)
  return buildFeed({
    title: SITE.name,
    description: t("site.description"),
    site: new URL(localePath(locale), site),
    language: locale,
    feedUrl: new URL(rssPath(locale), site).href,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: localePath(locale, `blog/${parseId(post.id).slug}`),
    })),
  })
}
