import { createSatteriMarkdownProcessor } from "@astrojs/markdown-satteri"
import {
  formatDiagnostic,
  isValidatedBlock,
  parseDocument,
  validateDocument,
  type MarkdownBodyData,
  type ValidatedDocumentNode,
} from "@contentbit/core"
import Callout from "../../blocks/Callout.astro"
import Faq from "../../blocks/Faq.astro"
import FaqItem from "../../blocks/FaqItem.astro"
import KeyTakeaways from "../../blocks/KeyTakeaways.astro"
import Quote from "../../blocks/Quote.astro"
import { registry } from "../../blocks/registry"

export { registry }

/** Every registry block must appear here: onInvalid="strict" throws otherwise. */
export const blockComponents = {
  callout: Callout,
  quote: Quote,
  "key-takeaways": KeyTakeaways,
  faq: Faq,
  "faq-item": FaqItem,
}

/**
 * Parse and validate a post body. Throws at build time with line-precise
 * diagnostics on invalid blocks — same philosophy as the glossary
 * dangling-slug guard.
 */
export function parsePost(id: string, body: string): ValidatedDocumentNode {
  const result = validateDocument(parseDocument(body), registry)
  if (!result.ok) {
    const details = result.diagnostics
      .map((d) => formatDiagnostic(d, id))
      .join("\n")
    throw new Error(
      `Invalid contentbit blocks in blog post "${id}":\n${details}`
    )
  }
  return result.document
}

/** Prose pipeline: Astro 7's own Sätteri markdown processor, built once. */
let processor: ReturnType<typeof createSatteriMarkdownProcessor> | undefined
export async function renderMarkdown(markdown: string): Promise<string> {
  processor ??= createSatteriMarkdownProcessor()
  const result = await (await processor).render(markdown)
  return result.code
}

export interface FaqEntry {
  question: string
  answerMarkdown: string
}

/** Question/answer pairs from the post's first faq block ([] if none). */
export function extractFaq(document: ValidatedDocumentNode): FaqEntry[] {
  for (const node of document.children) {
    if (node.type !== "block" || node.name !== "faq") continue
    return node.children.flatMap((child) => {
      if (
        child.type !== "block" ||
        !isValidatedBlock(child) ||
        child.name !== "faq-item"
      ) {
        return []
      }
      return [
        {
          question: String(child.props.question),
          answerMarkdown: (child.data as MarkdownBodyData).markdown,
        },
      ]
    })
  }
  return []
}
