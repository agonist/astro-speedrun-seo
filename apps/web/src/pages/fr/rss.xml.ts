import type { APIContext } from "astro";
import { buildFeed } from "@workspace/seo/lib/rss";
import { fr } from "../../i18n/fr";
import { localePath } from "../../i18n";
import { getPosts, parseId } from "../../lib/content";
import { SITE } from "../../site.config";

export async function GET(context: APIContext) {
  const posts = await getPosts("fr");
  return buildFeed({
    title: SITE.name,
    description: fr["site.description"],
    site: context.site ?? SITE.url,
    language: "fr",
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: localePath("fr", `blog/${parseId(post.id).slug}`),
    })),
  });
}
