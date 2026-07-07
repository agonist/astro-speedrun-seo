import { getCollection } from "astro:content";
import { createOgImageEndpoint } from "@workspace/seo/og/endpoint";
import { articleCard, type ArticleCardProps } from "@workspace/seo/og/template";
import { SITE } from "../../../site.config";

export const { getStaticPaths, GET } = createOgImageEndpoint<ArticleCardProps>({
  paths: async () => {
    const entries = await getCollection("glossary");
    return entries.map((entry) => ({
      params: { id: entry.id },
      props: {
        kicker: "Glossary",
        title: entry.data.term,
        meta: entry.data.definition.slice(0, 90),
        siteName: SITE.name,
      },
    }));
  },
  template: articleCard,
});
