# Contentbit Blog Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Blog posts become plain `.md` files rendered through contentbit's parse → validate → render pipeline with four custom typed directive blocks; a `faq` block auto-emits FAQPage JSON-LD; a `content:check` CLI gate validates content in CI.

**Architecture:** `apps/web/blocks/registry.ts` is the single source of truth (five `defineBlock` definitions) shared by the `contentbit validate` CLI and the renderer. `apps/web/src/lib/contentbit.ts` wraps parse/validate (throws with formatted diagnostics on invalid content), memoizes an `@astrojs/markdown-satteri` processor for prose, maps block names to Astro components in `apps/web/blocks/*.astro`, and extracts FAQ data for JSON-LD. `BlogPostPage.astro` swaps `render(post)` for `<ContentBlocks />`. MDX is removed.

**Tech Stack:** `@contentbit/core@^0.6.1`, `@contentbit/astro@^0.6.1`, `contentbit@^0.6.1` (CLI, dev), `@astrojs/markdown-satteri@^0.3.3` (already a direct dep of astro 7 — same version in our lockfile), `zod@^4`, schema-dts.

**Spec:** `docs/superpowers/specs/2026-07-08-contentbit-blog-design.md`

**Verified API facts (from the published 0.6.1 typings — do not re-derive from the website):**
- `defineBlock({ name, description, props?: ZodType, content, childOnly?, authoring })` — `authoring: { useWhen: string[], avoidWhen: string[], example: string }` is **required**.
- Content models: `markdownBody(opts?)` → data `{ markdown: string }`; `listItems({ marker: "bullet" | "ordered" | "signed", minItems?, maxItems? })` → data `{ items: Array<{ text: string; sign?: "+" | "-" }> }`; `childBlocks({ allowed: string[], minChildren? })` → data `{ blocks: BlockNode[] }`.
- `parseDocument(source)` → `{ document, diagnostics }`; `validateDocument(parsed, registry)` → `{ ok, document, diagnostics }`; `formatDiagnostic(d, file?)` → string.
- `<ContentBlocks document components renderMarkdown onInvalid />` from `@contentbit/astro/components`. Override components receive the block's validated props spread as component props plus reserved `node` (a `ValidatedBlockNode<TData>` with `.data`) and `ctx` (`{ renderMarkdown }`); nested child blocks arrive through the default `<slot />`.
- **`onInvalid="strict"` throws for any block that has no entry in `components`** — the map must cover all five block names.
- `createSatteriMarkdownProcessor(opts?)` from `@astrojs/markdown-satteri` resolves to a renderer whose `render(md)` resolves to `{ code }` (HTML string).
- `@contentbit/core` depends on `zod@^4` directly — the registry imports `z` from `"zod"` (NOT `"astro/zod"`) so the CLI can load it outside Vite.
- Child block syntax: `::faq-item{question="..."}` (two colons) closes implicitly at the next sibling or parent `:::`.

---

### Task 1: Dependencies, drop MDX, migrate content files to `.md`

The build stays green after this task: the renamed posts are plain Markdown (no JSX), still rendered by the old `render(post)` path.

**Files:**
- Modify: `apps/web/package.json`
- Modify: `apps/web/astro.config.ts`
- Modify: `apps/web/src/content.config.ts:8`
- Rename: `apps/web/src/content/blog/{en,fr}/*.mdx` → `*.md`

- [ ] **Step 1: Update `apps/web/package.json`**

In `dependencies`: remove `"@astrojs/mdx": "^7"`, add:

```json
"@astrojs/markdown-satteri": "^0.3.3",
"@contentbit/astro": "^0.6.1",
"@contentbit/core": "^0.6.1",
"zod": "^4"
```

In `devDependencies` add:

```json
"contentbit": "^0.6.1"
```

In `scripts` add:

```json
"content:check": "contentbit validate \"src/content/blog/**/[^_]*.md\" --registry ./blocks/registry.ts"
```

(The `[^_]*` mirrors the content-collection glob: underscore-prefixed drafts are excluded from both the site and the gate.)

- [ ] **Step 2: Remove the MDX integration from `apps/web/astro.config.ts`**

Delete line 1 (`import mdx from "@astrojs/mdx"`) and the `mdx(),` entry in `integrations`.

- [ ] **Step 3: Narrow the blog glob in `apps/web/src/content.config.ts`**

```ts
loader: glob({ pattern: "**/[^_]*.md", base: "./src/content/blog" }),
```

- [ ] **Step 4: Rename the five posts**

```bash
cd apps/web/src/content/blog
for f in en/*.mdx fr/*.mdx; do git mv "$f" "${f%.mdx}.md"; done
```

- [ ] **Step 5: Install and verify green**

```bash
pnpm install
pnpm turbo lint typecheck build --ui stream
```

Expected: all tasks pass, 41 pages built (post count unchanged — ids keep the same slugs because the loader strips extensions).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore(web): swap mdx for contentbit deps, migrate blog posts to .md"
```

---

### Task 2: Block registry

**Files:**
- Create: `apps/web/blocks/registry.ts`

- [ ] **Step 1: Write the registry**

```ts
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
    useWhen: ["Highlighting a tip, caveat, or warning adjacent to the main flow"],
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
    example: '::faq-item{question="Does it scale?"}\nYes — pages are generated at build time.',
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
  .add(faq)
  .add(faqItem)
```

- [ ] **Step 2: Verify the CLI loads the registry and passes on current (block-free) content**

```bash
cd apps/web && pnpm content:check
```

Expected: PASS (5 files, 0 blocks, 0 errors). If the CLI cannot load a TypeScript registry, STOP and report — do not work around it.

- [ ] **Step 3: Verify lint/typecheck**

```bash
pnpm turbo lint typecheck --ui stream
```

- [ ] **Step 4: Commit**

```bash
git add apps/web/blocks/registry.ts
git commit -m "feat(web): contentbit block registry (callout, quote, key-takeaways, faq)"
```

---

### Task 3: Block components

**Files:**
- Create: `apps/web/blocks/Callout.astro`
- Create: `apps/web/blocks/Quote.astro`
- Create: `apps/web/blocks/KeyTakeaways.astro`
- Create: `apps/web/blocks/Faq.astro`
- Create: `apps/web/blocks/FaqItem.astro`

All five follow the same contract: validated props arrive spread as component props; `node.data` carries the parsed body; markdown bodies render through `ctx.renderMarkdown`. Components use the template's existing tokens (`border-border`, `text-muted-foreground`, `bg-muted`) and `not-prose` so the typography plugin doesn't fight their internals.

- [ ] **Step 1: `Callout.astro`**

```astro
---
import type { AstroBlockContext } from "@contentbit/astro"
import type { MarkdownBodyData, ValidatedBlockNode } from "@contentbit/core"

interface Props {
  node: ValidatedBlockNode<MarkdownBodyData>
  ctx: AstroBlockContext
  type: "tip" | "note" | "warning"
  title?: string
}

const { node, ctx, type, title } = Astro.props
const html = await ctx.renderMarkdown(node.data.markdown)

const accents = {
  tip: "border-l-emerald-500",
  note: "border-l-sky-500",
  warning: "border-l-amber-500",
}
---

<aside
  class:list={[
    "not-prose my-8 rounded-r-lg border border-l-4 border-border bg-muted/40 px-5 py-4",
    accents[type],
  ]}
>
  {title && <p class="mb-1 text-sm font-semibold text-foreground">{title}</p>}
  <div
    class="text-sm leading-relaxed text-muted-foreground [&_a]:underline [&_code]:text-foreground"
    set:html={html}
  />
</aside>
```

- [ ] **Step 2: `Quote.astro`**

```astro
---
import type { AstroBlockContext } from "@contentbit/astro"
import type { MarkdownBodyData, ValidatedBlockNode } from "@contentbit/core"

interface Props {
  node: ValidatedBlockNode<MarkdownBodyData>
  ctx: AstroBlockContext
  author?: string
  role?: string
}

const { node, ctx, author, role } = Astro.props
const html = await ctx.renderMarkdown(node.data.markdown)
---

<figure class="not-prose my-8 border-l-2 border-foreground pl-5">
  <blockquote
    class="text-lg leading-relaxed text-foreground italic"
    set:html={html}
  />
  {
    author && (
      <figcaption class="mt-2 text-sm text-muted-foreground">
        — {author}
        {role && <span>, {role}</span>}
      </figcaption>
    )
  }
</figure>
```

- [ ] **Step 3: `KeyTakeaways.astro`**

```astro
---
import type { AstroBlockContext } from "@contentbit/astro"
import type { ListItemsData, ValidatedBlockNode } from "@contentbit/core"

interface Props {
  node: ValidatedBlockNode<ListItemsData>
  ctx: AstroBlockContext
  title?: string
}

const { node, title } = Astro.props
---

<section class="not-prose my-8 rounded-lg border border-border bg-muted/40 p-5">
  {
    title && (
      <p class="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </p>
    )
  }
  <ul class="space-y-2">
    {
      node.data.items.map((item) => (
        <li class="flex gap-2 text-sm leading-relaxed text-foreground">
          <span aria-hidden="true" class="text-muted-foreground">
            →
          </span>
          {item.text}
        </li>
      ))
    }
  </ul>
</section>
```

- [ ] **Step 4: `Faq.astro`** (children render through the slot)

```astro
---
interface Props {}
---

<section class="not-prose my-8 divide-y divide-border rounded-lg border border-border">
  <slot />
</section>
```

(No `node`/`ctx` needed; declare an empty Props so `astro check` doesn't infer `any`. The extra reserved props are simply unused.)

- [ ] **Step 5: `FaqItem.astro`** (native `<details>` — no client JS)

```astro
---
import type { AstroBlockContext } from "@contentbit/astro"
import type { MarkdownBodyData, ValidatedBlockNode } from "@contentbit/core"

interface Props {
  node: ValidatedBlockNode<MarkdownBodyData>
  ctx: AstroBlockContext
  question: string
}

const { node, ctx, question } = Astro.props
const html = await ctx.renderMarkdown(node.data.markdown)
---

<details class="group px-5 py-4">
  <summary
    class="cursor-pointer list-none text-sm font-medium text-foreground marker:hidden [&::-webkit-details-marker]:hidden"
  >
    <span class="mr-2 inline-block text-muted-foreground transition-transform group-open:rotate-90"
      >›</span
    >{question}
  </summary>
  <div
    class="mt-2 pl-5 text-sm leading-relaxed text-muted-foreground [&_a]:underline"
    set:html={html}
  />
</details>
```

- [ ] **Step 6: Verify**

```bash
pnpm turbo lint typecheck --ui stream
```

Expected: green (components are not referenced yet; this checks syntax and types only).

- [ ] **Step 7: Commit**

```bash
git add apps/web/blocks
git commit -m "feat(web): astro components for the four contentbit blocks"
```

---

### Task 4: Render helper `src/lib/contentbit.ts`

**Files:**
- Create: `apps/web/src/lib/contentbit.ts`

- [ ] **Step 1: Write the helper**

```ts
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
    throw new Error(`Invalid contentbit blocks in blog post "${id}":\n${details}`)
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
```

- [ ] **Step 2: Verify**

```bash
pnpm turbo lint typecheck --ui stream
```

Note: if `astro check` complains about the `.astro` imports' type in `blockComponents`, type the map as `Record<string, unknown>` — that is exactly the type `<ContentBlocks components>` accepts.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/lib/contentbit.ts
git commit -m "feat(web): contentbit parse/validate/render helper with faq extraction"
```

---

### Task 5: `faqPage` JSON-LD builder in `packages/seo`

**Files:**
- Modify: `packages/seo/src/lib/json-ld.ts`

- [ ] **Step 1: Add the builder**

Add `FAQPage` to the existing `schema-dts` type import at the top of the file, then append (matching the file's if-guard style):

```ts
export function faqPage(
  items: Array<{ question: string; answerHtml: string }>
): WithContext<FAQPage> {
  return {
    "@context": CONTEXT,
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      // Google permits a limited HTML subset in Answer.text; we pass our own
      // rendered markdown (repo-authored content, same pipeline as the page).
      acceptedAnswer: { "@type": "Answer", text: item.answerHtml },
    })),
  }
}
```

- [ ] **Step 2: Verify**

```bash
pnpm turbo lint typecheck --ui stream
```

- [ ] **Step 3: Commit**

```bash
git add packages/seo/src/lib/json-ld.ts
git commit -m "feat(seo): faqPage JSON-LD builder"
```

---

### Task 6: Swap the pipeline in `BlogPostPage.astro`

**Files:**
- Modify: `apps/web/src/components/pages/BlogPostPage.astro`

- [ ] **Step 1: Replace the render path**

In the frontmatter:

1. Change the `astro:content` import — drop `render`:
   ```ts
   import { getEntry, type CollectionEntry } from "astro:content"
   ```
2. Add imports:
   ```ts
   import type { Thing, WithContext } from "schema-dts"
   import { ContentBlocks } from "@contentbit/astro/components"
   import { faqPage } from "@workspace/seo/lib/json-ld"
   import {
     blockComponents,
     extractFaq,
     parsePost,
     renderMarkdown,
   } from "../../lib/contentbit"
   ```
   And widen the array declaration so the later `push` of a `FAQPage` typechecks
   (the inferred type would be `(WithContext<Article> | WithContext<BreadcrumbList>)[]`):
   ```ts
   const jsonLd: Array<WithContext<Thing>> = [
   ```
3. Replace `const { Content } = await render(post)` with:
   ```ts
   const document = parsePost(post.id, post.body ?? "")
   const faq = extractFaq(document)
   ```
4. After the existing `const jsonLd = [ ... ]` array, append:
   ```ts
   if (faq.length > 0) {
     jsonLd.push(
       faqPage(
         await Promise.all(
           faq.map(async (item) => ({
             question: item.question,
             answerHtml: await renderMarkdown(item.answerMarkdown),
           }))
         )
       )
     )
   }
   ```

- [ ] **Step 2: Replace `<Content />` in the template**

```astro
<div class="prose prose-neutral dark:prose-invert max-w-none">
  <ContentBlocks
    document={document}
    components={blockComponents}
    renderMarkdown={renderMarkdown}
    onInvalid="strict"
  />
</div>
```

- [ ] **Step 3: Verify full build**

```bash
pnpm turbo lint typecheck build --ui stream
```

Expected: 41 pages, green. Spot-check that prose still renders (headings, links intact — satteri now renders the body):

```bash
grep -c "<h2" apps/web/dist/blog/what-is-programmatic-seo/index.html
```

Expected: 3 (the three `##` headings).

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/components/pages/BlogPostPage.astro
git commit -m "feat(web): render blog posts through contentbit ContentBlocks"
```

---

### Task 7: Directive blocks in the sample posts

Coverage matrix: all four blocks appear; `faq` in en+fr `what-is-programmatic-seo` (exercises FAQPage JSON-LD in both locales); `internal-linking-at-scale` has no fr translation, so its callout also proves blocks render on the fr fallback URL.

**Files:**
- Modify: `apps/web/src/content/blog/en/what-is-programmatic-seo.md`
- Modify: `apps/web/src/content/blog/fr/what-is-programmatic-seo.md`
- Modify: `apps/web/src/content/blog/en/internal-linking-at-scale.md`
- Modify: `apps/web/src/content/blog/en/og-images-that-get-clicks.md`
- Modify: `apps/web/src/content/blog/fr/og-images-that-get-clicks.md`

- [ ] **Step 1: `en/what-is-programmatic-seo.md`** — insert a `key-takeaways` block right after the intro paragraph, and a FAQ section at the end:

After the first paragraph (`...produces them all.`), insert:

```markdown
:::key-takeaways{title="Key takeaways"}
- Programmatic SEO generates pages from data, not by hand
- It only works when every page answers a real query with real substance
- Thin pages fail silently: no penalty, just no rankings
- The plumbing (routes, hreflang, sitemaps, OG images) should be automatic
:::
```

At the end of the file, append:

```markdown

## FAQ

:::faq
::faq-item{question="Is programmatic SEO against Google's guidelines?"}
No. Scaled content is only a problem when it is thin or unoriginal. A useful dataset rendered into genuinely informative pages is exactly what search engines want to index.
::faq-item{question="How many pages do I need for programmatic SEO to work?"}
There is no threshold. Ten deep pages beat ten thousand thin ones — volume amplifies quality that already exists, it never substitutes for it.
::faq-item{question="What data makes a good programmatic dataset?"}
Data that is accurate, hard to find elsewhere, and naturally maps to queries people type — prices, comparisons, definitions, specifications, locations.
:::
```

- [ ] **Step 2: `fr/what-is-programmatic-seo.md`** — same structure, French copy:

After the first paragraph (`...les produit toutes.`), insert:

```markdown
:::key-takeaways{title="À retenir"}
- Le SEO programmatique génère des pages à partir de données, pas à la main
- Ça ne marche que si chaque page répond à une vraie requête avec du fond
- Les pages minces échouent en silence : pas de pénalité, juste pas de classement
- La plomberie (routes, hreflang, sitemaps, images OG) doit être automatique
:::
```

At the end of the file, append:

```markdown

## FAQ

:::faq
::faq-item{question="Le SEO programmatique est-il contraire aux consignes de Google ?"}
Non. Le contenu à grande échelle ne pose problème que s'il est mince ou sans originalité. Un dataset utile rendu en pages réellement informatives est exactement ce que les moteurs veulent indexer.
::faq-item{question="Combien de pages faut-il pour que ça fonctionne ?"}
Il n'y a pas de seuil. Dix pages profondes valent mieux que dix mille pages minces — le volume amplifie une qualité déjà présente, il ne la remplace jamais.
:::
```

(Two FAQ items vs three in English is deliberate: translations don't have to mirror structure.)

- [ ] **Step 3: `en/internal-linking-at-scale.md`** — after the "Encode relationships, not links" section's paragraph (`...with a \`related\` array on each term.`), insert:

```markdown
:::callout{type="tip" title="See it in the code"}
Open `apps/web/src/data/glossary.ts` — the `related` array is validated at build time, so a typo in a slug fails the build instead of silently dropping links.
:::
```

- [ ] **Step 4: `en/og-images-that-get-clicks.md`** — after the "The economics changed" paragraph (`...every page on every build.`), insert:

```markdown
:::quote{author="Jane Doe" role="SEO Lead"}
The image does the clicking for you. If your card is a generic banner, you paid for the impression and gave away the click.
:::
```

And after the final paragraph (`...the card failed.`), append:

```markdown

:::callout{type="warning"}
Satori supports neither `woff2` nor variable fonts — ship static-weight `woff` files, like the Inter files this template loads from `@fontsource/inter`.
:::
```

- [ ] **Step 5: `fr/og-images-that-get-clicks.md`** — after the final paragraph (`...la carte a échoué.`), append:

```markdown

:::callout{type="warning"}
Satori ne supporte ni `woff2` ni les polices variables — livrez des fichiers `woff` à graisse fixe, comme les fichiers Inter que ce template charge depuis `@fontsource/inter`.
:::
```

- [ ] **Step 6: Validate and build**

```bash
cd apps/web && pnpm content:check
cd ../.. && pnpm turbo build --ui stream
```

Expected: content:check PASS; build green.

- [ ] **Step 7: Verify rendered output and JSON-LD**

```bash
grep -o '"@type":"FAQPage"' apps/web/dist/blog/what-is-programmatic-seo/index.html
grep -o '"@type":"FAQPage"' apps/web/dist/fr/blog/what-is-programmatic-seo/index.html
grep -c "<details" apps/web/dist/blog/what-is-programmatic-seo/index.html
grep -o 'data-block\|<aside' apps/web/dist/fr/blog/internal-linking-at-scale/index.html | head -1
```

Expected: FAQPage present in en and fr; 3 `<details>` in en; `<aside` present on the fr fallback page (en content, callout rendered).

- [ ] **Step 8: Commit**

```bash
git add apps/web/src/content/blog
git commit -m "feat(web): showcase contentbit blocks in sample posts"
```

---

### Task 8: CI gate — turbo task + negative test

**Files:**
- Modify: `turbo.json`

- [ ] **Step 1: Add the turbo task**

In `turbo.json` `tasks`, add:

```json
"content:check": {
  "inputs": ["src/content/blog/**", "blocks/**"]
}
```

- [ ] **Step 2: Verify the task runs**

```bash
pnpm turbo content:check --ui stream
```

Expected: web#content:check passes.

- [ ] **Step 3: Negative test — prove the gate catches a bad block**

Temporarily change `type="warning"` to `type="danger"` in `apps/web/src/content/blog/en/og-images-that-get-clicks.md`, then:

```bash
pnpm turbo content:check --ui stream; echo "exit: $?"
pnpm turbo build --ui stream; echo "exit: $?"
```

Expected: BOTH fail non-zero — content:check with a `CB_PROPS_INVALID` diagnostic naming file and line; build with the `parsePost` error for the same post. This is acceptance criterion 4 of the spec.

- [ ] **Step 4: Revert the deliberate breakage**

```bash
git checkout apps/web/src/content/blog/en/og-images-that-get-clicks.md
pnpm turbo content:check --ui stream
```

Expected: green again.

- [ ] **Step 5: Commit**

```bash
git add turbo.json
git commit -m "ci: contentbit content:check turbo task"
```

---

### Task 9: README "Writing content" section

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Add the section**

Insert a `## Writing content` section after the existing project-structure/adding-a-section material (read the README first and place it where content authoring naturally fits). Content:

````markdown
## Writing content

Blog posts are plain Markdown in `apps/web/src/content/blog/<locale>/` — no MDX. Rich
elements use [contentbit](https://contentbit.dev/) typed directive blocks: validated
against a schema at build time, rendered by Astro components, and still readable as
plain text in any editor. Invalid blocks fail the build, not the reader.

Four blocks ship with the template:

```markdown
:::callout{type="tip" title="Optional title"}
Body is regular Markdown. Types: `tip`, `note`, `warning`.
:::

:::quote{author="Jane Doe" role="SEO Lead"}
A pull-quote with optional attribution.
:::

:::key-takeaways{title="Key takeaways"}
- Two to six bullet points
- Rendered as a highlight box
:::

:::faq
::faq-item{question="Child blocks use two colons?"}
Yes — they close implicitly at the next `::faq-item` or the parent `:::`.
:::
```

A `:::faq` block on a post automatically emits `FAQPage` JSON-LD alongside the
article's structured data.

**Adding a block:** define it in `apps/web/blocks/registry.ts` (`defineBlock` with a
zod props schema and a content model), create a component in `apps/web/blocks/`, and
map it in `blockComponents` in `apps/web/src/lib/contentbit.ts` — the map must cover
every registered block. The registry drives both rendering and the CLI gate:

```sh
pnpm --filter web content:check   # validates all posts against the registry
```
````

- [ ] **Step 2: Check for stale claims**

```bash
grep -rn "mdx\|MDX" README.md
```

Fix any leftover references to MDX blog posts.

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: writing-content guide for contentbit blocks"
```

---

### Task 10: Full gate and dist verification

- [ ] **Step 1: Full pipeline**

```bash
pnpm turbo lint typecheck content:check build --ui stream
```

Expected: all green.

- [ ] **Step 2: Acceptance checks against `apps/web/dist`**

```bash
# 2. Block markup inside prose, en and fr
grep -c "not-prose" apps/web/dist/blog/what-is-programmatic-seo/index.html          # >= 2 (takeaways + faq)
grep -c "not-prose" apps/web/dist/fr/blog/what-is-programmatic-seo/index.html       # >= 2
# 3. FAQPage JSON-LD in both locales
grep -o '"@type":"FAQPage"' apps/web/dist/blog/what-is-programmatic-seo/index.html
grep -o '"@type":"FAQPage"' apps/web/dist/fr/blog/what-is-programmatic-seo/index.html
# 5. Fallback page: blocks render, canonical points at the en original
grep -o '<aside[^>]*' apps/web/dist/fr/blog/internal-linking-at-scale/index.html | head -1
grep -o '<link rel="canonical"[^>]*' apps/web/dist/fr/blog/internal-linking-at-scale/index.html
# 6. No mdx leftovers
grep -rn "@astrojs/mdx" apps/web/package.json apps/web/astro.config.ts || echo "clean"
find apps/web/src -name "*.mdx" | wc -l                                             # 0
```

Expected: canonical on the fallback page is `https://speedrun-seo.example.com/blog/internal-linking-at-scale/` (en URL).

- [ ] **Step 3: Visual spot-check**

Run `pnpm --filter web preview` and screenshot `/blog/what-is-programmatic-seo/` (key-takeaways box, FAQ accordion) and `/fr/blog/og-images-that-get-clicks/` (warning callout). Verify blocks look native to the design — spacing, tokens, dark palette.

- [ ] **Step 4: Commit any fixes; final commit if dirty**

```bash
git status
```
