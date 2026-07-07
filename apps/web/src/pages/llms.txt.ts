import type { APIRoute } from "astro"
import { buildLlmsTxt } from "@workspace/seo/lib/llmstxt"
import { en } from "../i18n/en"
import { localePath } from "../i18n"
import { getGlossaryEntries, getPosts, parseId } from "../lib/content"
import { SITE } from "../site.config"

export const GET: APIRoute = async () => {
  const posts = await getPosts("en")
  const terms = await getGlossaryEntries("en")

  const body = buildLlmsTxt({
    name: SITE.name,
    description: en["site.description"],
    sections: [
      {
        name: "Blog",
        links: posts.map((post) => ({
          title: post.data.title,
          url: new URL(
            localePath("en", `blog/${parseId(post.id).slug}`),
            SITE.url
          ).href,
          description: post.data.description,
        })),
      },
      {
        name: "Glossary",
        links: terms.map((term) => ({
          title: term.data.term,
          url: new URL(localePath("en", `glossary/${term.data.slug}`), SITE.url)
            .href,
          description: term.data.definition,
        })),
      },
      {
        name: "Pages",
        links: [
          {
            title: en["about.title"],
            url: new URL(localePath("en", "about"), SITE.url).href,
            description: en["about.description"],
          },
        ],
      },
    ],
  })

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  })
}
