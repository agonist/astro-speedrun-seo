import { defineSeoConfig } from "@contentbit/core"

/**
 * SEO contract for blog posts. `contentbit doctor` reports findings against
 * it, and `contentbit brief <slug>` prints an agent-ready structure contract
 * before writing. This is a contract on the content, not a generator — pages
 * that miss it show up as ranked findings, never as build failures.
 */
export default defineSeoConfig({
  pageTypes: {
    article: {
      requiredFrontmatter: ["title", "description", "keywords"],
      recommendedBlocks: ["key-takeaways"],
      minOutgoingLinks: 1,
    },
  },
  // Every blog post is an article unless a `pages` entry says otherwise.
  pageDefaults: [{ pathPrefix: "src/content/blog", type: "article" }],
  pages: {
    "let-an-agent-write-your-content": {
      type: "article",
      intent: "Show how coding agents write validated contentbit content",
      keywords: {
        primary: "llm agent content workflow",
        secondary: ["claude code skills", "validated markdown"],
      },
      linksTo: ["write-content-with-typed-blocks"],
    },
  },
})
