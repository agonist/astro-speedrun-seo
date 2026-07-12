# astro-speedrun-seo

A production-shaped Astro template for multilingual, programmatic SEO. It
ships a fully static site with en/fr routes, typed Markdown content, build-time
social images, structured data, localized feeds, llms.txt, robots.txt, and an
i18n sitemap.

This is the reference application for [Contentbit](https://contentbit.dev/).
Contentbit owns portable content contracts, validation, briefs, links, Doctor,
and Studio. This repository shows how a real Astro host turns those contracts
into routes, metadata, feeds, images, and deployable pages.

Use this template when you want the complete application. If you only need
typed Markdown and a renderer in an existing project, start with the
[Contentbit tutorial](https://contentbit.dev/docs).

## Fast start

```bash
pnpm install
pnpm dev
```

Open the local URL printed by Astro. Before making changes, prove that your
environment passes the same gate as CI:

```bash
pnpm check
```

That one command covers formatting, linting, types, tests, strict content
validation, the host-aware Doctor policy, and a production build.

## Make it yours: first production pass

1. Edit `apps/web/src/site.config.ts` (URL, name, twitter handle)
2. Replace sample content in `apps/web/src/content/` (blog and authors)
3. Replace the example dataset in `apps/web/src/data/glossary.ts`
4. Adjust dictionaries and locales in `apps/web/src/i18n/`
5. Replace visual branding and navigation in `apps/web/src/components/`
6. Run `pnpm content:doctor`, review with `pnpm content:studio`, then run
   `pnpm check`

Treat the glossary as an executable example, not required architecture. Keep
it when its dataset and routes resemble the section you plan to ship; otherwise
replace or remove it deliberately.

## Content workflow

Blog posts are plain Markdown in
`apps/web/src/content/blog/<locale>/`—no MDX and no component imports. Rich
elements use typed Contentbit directive blocks. The registry validates them at
build time, Astro components render them, and the source stays readable in any
editor.

The shared project interface is `apps/web/contentbit.config.ts`. It defines the
content glob, block registry, locale-aware link identity, and the path to
`contentbit.seo.config.ts`. The SEO config defines page-family contracts and
planned pages; it is intentionally separate because those rules describe
content, not command discovery.

Use this loop for every meaningful content change:

```bash
pnpm content:doctor  # ranked repair plan; new findings fail the policy
pnpm content:studio  # local, read-only human review surface
pnpm check           # complete shipping gate
```

`apps/web/scripts/doctor-policy.mjs` is host-aware. It allows only documented
facts supplied outside Markdown: the layout-rendered H1, intended English
fallback coverage, and the typed glossary route. A new or changed finding fails
CI until you fix it or explicitly update the policy with a reason.

## Typed blocks

The registry contains five author-facing blocks plus the child-only
`faq-item`: `callout`, `quote`, `key-takeaways`, `stat`, and `faq`.

```md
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

:::stat{value="5" label="author-facing blocks"}
Optional context is ordinary Markdown.
:::

:::faq
::faq-item{question="Child blocks use two colons?"}
Yes — they close implicitly at the next `::faq-item` or the parent `:::`.
:::
```

A `:::faq` block on a post automatically emits `FAQPage` JSON-LD alongside the
article's structured data.

To add a block, define its schema and content model in
`apps/web/blocks/registry.ts`, create an Astro component in
`apps/web/blocks/`, and add it to `blockComponents` in
`apps/web/src/lib/contentbit.ts`. The component map must cover every registered
block, so a half-wired block fails during development and build.

## Extend the SEO architecture

### Add a programmatic section

Copy the glossary pattern: a typed dataset in `apps/web/src/data/`, a loader in
`apps/web/src/content.config.ts`, route files for each locale, and an OG endpoint
under `apps/web/src/pages/og/`. Sitemap and hreflang discover generated routes;
add the new section to `apps/web/src/pages/llms.txt.ts`.

### Add a locale

1. Add it to `locales` in `apps/web/src/i18n/locales.ts` and `astro.config.ts`.
2. Create its dictionary file; TypeScript identifies missing keys.
3. Copy the existing locale route tree under `apps/web/src/pages/<locale>/`.
4. Add translated content folders. Entries without a translation fall back to
   English by design.

### Reuse SEO primitives

`packages/seo` owns framework-facing primitives shared by the site:

- `<Seo />` for canonical, Open Graph, Twitter, and hreflang metadata
- JSON-LD builders typed with `schema-dts`
- Satori templates and `createOgImageEndpoint()`
- llms.txt, robots.txt, and localized RSS builders

Behavior tests cover these outputs. Keep application policy in `apps/web` and
generic builders in `packages/seo`.

## Learn the template in order

The example blog doubles as executable onboarding. Read the articles in this
order; each one builds on the repository state you already have:

1. [Make this template yours](apps/web/src/content/blog/en/make-this-template-yours.md)
2. [Write content with typed blocks](apps/web/src/content/blog/en/write-content-with-typed-blocks.md)
3. [Define your own block](apps/web/src/content/blog/en/define-your-own-block.md)
4. [Grow an internal-link graph](apps/web/src/content/blog/en/grow-an-internal-link-graph.md)
5. [Review content with Studio and Doctor](apps/web/src/content/blog/en/review-content-with-studio-and-doctor.md)
6. [Let an agent write your content](apps/web/src/content/blog/en/let-an-agent-write-your-content.md)
7. [Ship a programmatic SEO section](apps/web/src/content/blog/en/ship-a-pseo-section.md)

The same articles render under `/blog/<slug>/` in the running template.

For portable Contentbit behavior, use the
[Contentbit documentation](https://contentbit.dev/docs). In particular:

- [project configuration](https://contentbit.dev/docs/guides/project-config)
- [programmatic SEO workflow](https://contentbit.dev/docs/guides/programmatic-seo)
- [Content Doctor](https://contentbit.dev/docs/guides/doctor)
- [Astro rendering](https://contentbit.dev/docs/guides/astro)

## Repository structure

- `apps/web` — site routes, content, blocks, metadata endpoints, and host policy
- `packages/seo` — reusable SEO components, schemas, feeds, and image builders
- `packages/ui` — shared shadcn/ui components

## Commands

| Command               | Purpose                                            |
| --------------------- | -------------------------------------------------- |
| `pnpm check`          | Complete release-readiness and CI gate.            |
| `pnpm dev`            | Start the Astro development server.                |
| `pnpm build`          | Build the static production site.                  |
| `pnpm lint`           | Run Oxlint across workspaces.                      |
| `pnpm format`         | Format maintained source and active documentation. |
| `pnpm test`           | Test SEO behavior and the Doctor policy.           |
| `pnpm typecheck`      | Run Astro and TypeScript checks.                   |
| `pnpm content:check`  | Validate blog content and typed blocks strictly.   |
| `pnpm content:studio` | Open the local content dashboard.                  |
| `pnpm content:links`  | Build or heal the internal-link index.             |
| `pnpm content:doctor` | Run the host-aware ranked content repair plan.     |
