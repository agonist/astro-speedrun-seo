import { defineContentConfig } from "@contentbit/core"

export default defineContentConfig({
  content: "src/content/blog/**/[^_]*.md",
  registry: "./blocks/registry.ts",
  genericBlocks: false,
  links: {
    resolve: "same-locale-slug",
    defaultLocale: "en",
  },
  seo: "./contentbit.seo.config.ts",
})
