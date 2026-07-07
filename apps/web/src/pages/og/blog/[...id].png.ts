import { getCollection, getEntry } from "astro:content"
import { createOgImageEndpoint } from "@workspace/seo/og/endpoint"
import { articleCard, type ArticleCardProps } from "@workspace/seo/og/template"
import { SITE } from "../../../site.config"

export const { getStaticPaths, GET } = createOgImageEndpoint<ArticleCardProps>({
  paths: async () => {
    const posts = (await getCollection("blog")).filter(
      (entry) => !entry.data.draft
    )
    return Promise.all(
      posts.map(async (post) => {
        const author = await getEntry(post.data.author)
        return {
          params: { id: post.id },
          props: {
            kicker: "Blog",
            title: post.data.title,
            meta: [
              author?.data.name,
              post.data.pubDate.toISOString().slice(0, 10),
            ]
              .filter(Boolean)
              .join(" · "),
            siteName: SITE.name,
          },
        }
      })
    )
  },
  template: articleCard,
})
