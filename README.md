# astro-speedrun-seo

A monorepo starter template with everything pre-wired for **programmatic SEO**:
fully static Astro site, en/fr i18n, build-time OG images, llms.txt, robots.txt,
i18n sitemap, per-locale RSS — with all SEO primitives in a reusable package.

## Stack

Astro 6 (SSG) · React 19 · Tailwind 4 · shadcn/ui · oxlint · Prettier · Turborepo · pnpm

## Structure

- `apps/web` — the site: landing, blog (MDX + authors), glossary (example programmatic section), all SEO endpoints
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

## Commands

| Command | |
| --- | --- |
| `pnpm dev` | dev server |
| `pnpm build` | static production build |
| `pnpm lint` | oxlint |
| `pnpm format` | prettier |
| `pnpm typecheck` | astro check + tsc |
