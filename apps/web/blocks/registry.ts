import {
  childBlocks,
  createBlockRegistry,
  defineBlock,
  listItems,
  markdownBody,
} from "@contentbit/core"
import { z } from "zod"

export const callout = defineBlock({
  name: "callout",
  description: "Aside for a tip, note, or warning that supports nearby prose.",
  props: z.object({
    type: z.enum(["tip", "note", "warning"]).default("note"),
    title: z.string().optional(),
  }),
  content: markdownBody({ required: true }),
  authoring: {
    useWhen: [
      "Highlighting a tip, caveat, or warning adjacent to the main flow",
    ],
    avoidWhen: ["The point belongs in the article body itself"],
    example:
      ':::callout{type="tip" title="Shortcut"}\nRun `pnpm turbo build` to build every workspace at once.\n:::',
  },
})

export const quote = defineBlock({
  name: "quote",
  description: "Pull-quote with optional attribution.",
  props: z.object({
    author: z.string().optional(),
    role: z.string().optional(),
  }),
  content: markdownBody({ required: true }),
  authoring: {
    useWhen: ["Quoting a person or source verbatim"],
    avoidWhen: ["Paraphrasing — keep paraphrases in prose"],
    example:
      ':::quote{author="Jane Doe" role="SEO Lead"}\nThe best programmatic page is one a human would have written anyway.\n:::',
  },
})

export const keyTakeaways = defineBlock({
  name: "key-takeaways",
  description: "Highlight box of the article's main points.",
  props: z.object({
    title: z.string().optional(),
  }),
  content: listItems({ marker: "bullet", minItems: 2, maxItems: 6 }),
  authoring: {
    useWhen: ["Summarizing 2-6 main points, typically near the top of a post"],
    avoidWhen: ["The list items need multiple paragraphs each"],
    example:
      ':::key-takeaways{title="Key takeaways"}\n- Generate pages from data, not by hand\n- Thin pages fail silently, not loudly\n:::',
  },
})

export const faqItem = defineBlock({
  name: "faq-item",
  description: "One question/answer pair inside a faq block.",
  props: z.object({
    question: z.string(),
  }),
  content: markdownBody({ required: true }),
  childOnly: true,
  authoring: {
    useWhen: ["Only inside a faq block"],
    avoidWhen: ["Outside a faq block"],
    example:
      '::faq-item{question="Does it scale?"}\nYes — pages are generated at build time.',
  },
})

export const stat = defineBlock({
  name: "stat",
  description: "One highlighted metric with a label and optional context.",
  props: z.object({
    value: z.string(),
    label: z.string(),
  }),
  content: markdownBody({ required: false }),
  authoring: {
    useWhen: ["Calling out a single number the surrounding prose argues from"],
    avoidWhen: [
      "Several related numbers — use a table",
      "The number is incidental to the argument",
    ],
    example:
      ':::stat{value="5" label="typed blocks ship with this template"}\nCounted from `blocks/registry.ts` — the registry is the single source of truth.\n:::',
  },
})

export const faq = defineBlock({
  name: "faq",
  description:
    "FAQ section of faq-item children. Automatically emits FAQPage JSON-LD on blog posts.",
  content: childBlocks({ allowed: ["faq-item"], minChildren: 1 }),
  authoring: {
    useWhen: ["Ending a post with real questions readers ask"],
    avoidWhen: ["Manufacturing filler questions for SEO"],
    example:
      ':::faq\n::faq-item{question="Does it scale?"}\nYes — pages are generated at build time.\n::faq-item{question="Is MDX supported?"}\nNo, posts are plain Markdown with typed blocks.\n:::',
  },
})

export const registry = createBlockRegistry()
  .add(callout)
  .add(quote)
  .add(keyTakeaways)
  .add(stat)
  .add(faq)
  .add(faqItem)

// The contentbit CLI requires the registry module to default-export an
// array of block definitions (it builds its own registry via `use()`).
export default registry.all()
