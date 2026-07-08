# Contentbit blog pipeline — design

**Date:** 2026-07-08
**Status:** Approved
**Depends on:** 2026-07-07 SEO template (shipped)

## Goal

Replace the blog's Markdown rendering pipeline with [contentbit](https://contentbit.dev/) — typed, schema-validated directive blocks in plain Markdown, built for LLM-generated content. Blog posts become `.md` files rendered through contentbit's parse → validate → render flow; invalid blocks fail the static build.

## Decisions (locked with user)

- **All-in pipeline:** contentbit renders blog posts. `render()` from `astro:content` is no longer used for blog. MDX support is dropped (`@astrojs/mdx` removed, blog glob narrowed to `*.md`).
- **Custom blocks only:** no `@contentbit/astro-pack`. Four hand-written blocks styled to match the template.
- **Block set:** `callout`, `quote`, `key-takeaways`, `faq` (with child `faq-item`).

## Architecture

### Packages

`apps/web` gains dependencies `@contentbit/core` and `@contentbit/astro`. `@astrojs/mdx` is removed from `apps/web` (nothing else uses it; `astro.config.ts` drops the `mdx()` integration).

### Registry — single source of truth

`apps/web/blocks/registry.ts` exports a `createBlockRegistry()` with four `defineBlock` definitions (zod props). The same registry drives CLI validation and rendering.

| Block | Props | Content model |
| --- | --- | --- |
| `callout` | `type: "tip" \| "note" \| "warning"` (default `note`), `title?` | `markdownBody()` |
| `quote` | `author?`, `role?` | `markdownBody()` |
| `key-takeaways` | — | `listItems()` |
| `faq` | — | `childBlocks()` of `faq-item` |
| `faq-item` | `question` (required); `childOnly: true` | `markdownBody()` |

Every block gets an `authoring` hint so contentbit's LLM agent guidance stays accurate.

### Components

One Astro component per block in `apps/web/blocks/` (`Callout.astro`, `Quote.astro`, `KeyTakeaways.astro`, `Faq.astro`, `FaqItem.astro`) — child blocks map through the same `components` map (`"faq-item": FaqItem`). Styling matches the existing template: Tailwind 4 utilities, `border-border` / `text-muted-foreground` palette, works inside the `prose` container. Markdown bodies render via `ctx.renderMarkdown`.

### Render helper

`apps/web/src/lib/contentbit.ts` exports:

- `registry` — the shared block registry (re-export from `blocks/registry.ts`).
- `parsePost(body: string)` — `validateDocument(parseDocument(body), registry)`, returns the validated document.
- `blockComponents` — the `components` map for `<ContentBlocks />`.
- `extractFaq(document)` — walks the validated document and returns `{ question, answerMarkdown }[]` from all `faq` blocks in document order (empty array if none).

`BlogPostPage.astro` replaces `const { Content } = await render(post)` with the contentbit flow and renders `<ContentBlocks document={...} components={blockComponents} renderMarkdown={...} onInvalid="strict" />` inside the existing `prose` div. `onInvalid="strict"` makes invalid blocks a build failure (static output means this is a real gate, matching the glossary dangling-slug guard philosophy).

**renderMarkdown:** the contentbit Astro guide references `@astrojs/markdown-satteri` (`createSatteriMarkdownProcessor`) for delegating prose to Astro's own processor on Astro 7. Task 1 of the plan verifies what actually resolves in this workspace; if unavailable, use `defaultRenderMarkdown` from `@contentbit/astro`. Whichever is used, it is wrapped once in `src/lib/contentbit.ts` so pages never care.

### FAQ → JSON-LD

`packages/seo/src/lib/json-ld.ts` gains a `faqPage()` builder (schema-dts `FAQPage` with `mainEntity: Question[]`, `acceptedAnswer.text` as plain text — markdown stripped or rendered-then-stripped, matching Google's guidance). `BlogPostPage.astro` calls `extractFaq()`; when non-empty, appends `faqPage(...)` to the page's `jsonLd` array. Authors write one `:::faq` directive and get FAQ rich-result markup for free.

### Validation gate

`apps/web/package.json` gains:

```json
"content:check": "contentbit validate \"src/content/blog/**/*.md\" --registry ./blocks/registry.ts"
```

`turbo.json` gains a `content:check` task (inputs: blog content + registry) run alongside `lint`/`typecheck` in CI and the pre-merge gate. The CLI strips frontmatter before validation, so it judges the same bytes Astro delivers as `entry.body`.

### Content migration

- The 5 sample posts (en: `internal-linking-at-scale`, `og-images-that-get-clicks`, `what-is-programmatic-seo`; fr: `og-images-that-get-clicks`, `what-is-programmatic-seo`) convert from `.mdx` to `.md`.
- Across the set, all four blocks appear at least once, including in a fr post and in a fallback-rendered post (en content served on a fr URL) to prove locale fallback survives the pipeline.
- `what-is-programmatic-seo` (en + fr) gets a `:::faq` so the FAQPage JSON-LD path is exercised in both locales in the built output.
- `content.config.ts` blog glob pattern changes from `**/*.{md,mdx}` to `**/*.md`.

### Docs

README gets a "Writing content" section: directive syntax primer, the four shipped blocks with copy-paste examples, how to add a block (registry entry + component + components map), and the `content:check` gate. The llms.txt guidance line stays accurate.

## Out of scope

- Glossary content (stays inline data — no markdown bodies).
- `@contentbit/astro-pack`, contentbit Studio, internal-linking/SEO-brief features.
- Any non-blog page rendering changes.

## Error handling

- Invalid block in a post → build fails (strict mode) and `content:check` fails in CI with line-precise diagnostics.
- Post with no directives → renders as plain markdown prose through `renderMarkdown`; zero blocks is valid.
- `faq` block absent → no FAQPage JSON-LD emitted (no empty `mainEntity`).

## Testing / acceptance

1. `pnpm turbo lint typecheck content:check build --ui stream` fully green.
2. Built post HTML contains rendered callout/quote/key-takeaways/faq markup inside the `prose` container, en and fr.
3. `what-is-programmatic-seo` HTML (en and fr) contains a `FAQPage` JSON-LD script alongside the existing `Article` + `BreadcrumbList`.
4. A deliberately broken directive (bad prop) fails both `content:check` and `astro build` — verified once during implementation, then reverted.
5. Fallback page (fr URL, en content) renders blocks and keeps its canonical pointing at the en original.
6. No `@astrojs/mdx` or `.mdx` references remain in `apps/web`.
