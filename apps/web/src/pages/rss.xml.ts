import type { APIContext } from "astro";
import { buildFeed } from "@workspace/seo/lib/rss";
import { en } from "../i18n/en";
import { localePath } from "../i18n";
import { getPosts, parseId } from "../lib/content";
import { SITE } from "../site.config";

export async function GET(context: APIContext) {
  const posts = await getPosts("en");
  return buildFeed({
    title: SITE.name,
    description: en["site.description"],
    site: context.site ?? SITE.url,
    language: "en",
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: localePath("en", `blog/${parseId(post.id).slug}`),
    })),
  });
}
