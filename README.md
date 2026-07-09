# astro-speedrun-seo

A monorepo starter template with everything pre-wired for **programmatic SEO**:
fully static Astro site, en/fr i18n, build-time OG images, llms.txt, robots.txt,
i18n sitemap, per-locale RSS — with all SEO primitives in a reusable package.

## Stack

Astro 7 (SSG) · React 19 · Tailwind 4 · shadcn/ui · contentbit · oxlint · Prettier · Turborepo · pnpm

## Structure

- `apps/web` — the site: landing, blog (Markdown + contentbit blocks + authors), glossary (example programmatic section), all SEO endpoints
- `packages/ui` — shared UI components (shadcn/ui)
- `packages/seo` — reusable SEO primitives:
  - `<Seo />` head component (canonical, OG/Twitter, hreflang)
  - JSON-LD builders typed with schema-dts
  - satori OG image templates + `createOgImageEndpoint()`
  - llms.txt / robots.txt / RSS builders

## Getting started

```bash
pnpm install
pnpm dev
```

## Make it yours

1. Edit `apps/web/src/site.config.ts` (URL, name, twitter handle)
2. Replace sample content in `apps/web/src/content/` (blog, authors)
3. Replace the example dataset in `apps/web/src/data/glossary.ts`
4. Adjust dictionaries in `apps/web/src/i18n/`

## Adding a programmatic section

Copy the glossary pattern: a typed dataset in `src/data/`, a collection in
`src/content.config.ts`, two route files per locale, and an OG endpoint under
`src/pages/og/`. Sitemap and hreflang pick it up automatically; add the new section to `src/pages/llms.txt.ts`.

## Adding a locale

1. Add it to `locales` in `apps/web/src/i18n/locales.ts` and `astro.config.ts`
2. Create the dictionary file (the type errors guide you)
3. Create `src/pages/<locale>/...` route files (copy the `fr` tree)
4. Add translated content folders — untranslated entries fall back to English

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
pnpm content:check    # validates all posts against the registry
pnpm content:studio   # read-only dashboard: content health, block usage, previews
```

## Commands

| Command | |
| --- | --- |
| `pnpm dev` | dev server |
| `pnpm build` | static production build |
| `pnpm lint` | oxlint |
| `pnpm format` | prettier |
| `pnpm typecheck` | astro check + tsc |
| `pnpm content:check` | validate contentbit blocks in blog posts |
| `pnpm content:studio` | local content dashboard (health, blocks, links) |
| `pnpm content:links` | build/heal the internal-link index from post frontmatter |
| `pnpm content:doctor` | ranked content repair plan (validation, links, thin sections, SEO contract) |
