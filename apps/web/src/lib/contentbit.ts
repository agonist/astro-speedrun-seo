import { createSatteriMarkdownProcessor } from "@astrojs/markdown-satteri"
import {
  formatDiagnostic,
  isValidatedBlock,
  parseDocument,
  validateDocument,
  type BlockDefinition,
  type ContentNode,
  type ValidatedBlockNode,
  type ValidatedDocumentNode,
} from "@contentbit/core"
import Callout from "../../blocks/Callout.astro"
import Faq from "../../blocks/Faq.astro"
import FaqItem from "../../blocks/FaqItem.astro"
import KeyTakeaways from "../../blocks/KeyTakeaways.astro"
import Quote from "../../blocks/Quote.astro"
import Stat from "../../blocks/Stat.astro"
import { faqItem, registry } from "../../blocks/registry"

export { registry }

/** Every registry block must appear here: onInvalid="strict" throws otherwise. */
export const blockComponents = {
  callout: Callout,
  quote: Quote,
  "key-takeaways": KeyTakeaways,
  stat: Stat,
  faq: Faq,
  "faq-item": FaqItem,
}

/**
 * Parse and validate a post body. Throws at build time with line-precise
 * diagnostics on invalid blocks — same philosophy as the glossary
 * dangling-slug guard.
 *
 * Diagnostic line numbers are relative to the post body (frontmatter is
 * stripped from `entry.body`); the `content:check` CLI reports file-absolute
 * lines.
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
  for (const d of result.diagnostics) {
    console.warn(formatDiagnostic(d, id))
  }
  return result.document
}

/**
 * Prose pipeline: Astro 7's own Sätteri markdown processor, built once.
 *
 * The processor uses Sätteri defaults and does NOT inherit `markdown`
 * settings from astro.config.ts — if markdown config is ever added there,
 * mirror it in `createSatteriMarkdownProcessor(...)`.
 */
let processor: ReturnType<typeof createSatteriMarkdownProcessor> | undefined
export async function renderMarkdown(markdown: string): Promise<string> {
  processor ??= createSatteriMarkdownProcessor()
  const result = await (await processor).render(markdown)
  // The processor tags relative-path images with an __ASTRO_IMAGE_ marker for
  // Astro's vite pipeline to resolve — which never runs here. Fail loudly
  // instead of shipping an <img> with no src.
  if (result.code.includes("__ASTRO_IMAGE_")) {
    throw new Error(
      "Relative image paths are not supported in blog markdown. Put images in public/ and reference them absolutely, e.g. ![alt](/images/pic.png)."
    )
  }
  return result.code
}

export interface FaqEntry {
  question: string
  answerMarkdown: string
}

/** Narrow a node to a validated block of a specific registry definition. */
function isBlockOf<T>(
  node: ContentNode,
  def: BlockDefinition<T>
): node is ValidatedBlockNode<T> {
  return isValidatedBlock(node) && node.definition === def
}

/**
 * Question/answer pairs from all faq blocks in document order ([] if none).
 * Walks top-level children only — nested faq blocks inside container blocks
 * would not feed JSON-LD.
 */
export function extractFaq(document: ValidatedDocumentNode): FaqEntry[] {
  const entries: FaqEntry[] = []
  for (const node of document.children) {
    if (node.type !== "block" || node.name !== "faq") continue
    for (const child of node.children) {
      if (!isBlockOf(child, faqItem)) continue
      entries.push({
        question: String(child.props.question),
        answerMarkdown: child.data.markdown,
      })
    }
  }
  return entries
}
