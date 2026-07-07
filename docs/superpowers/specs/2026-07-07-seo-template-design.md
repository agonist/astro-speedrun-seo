# astro-speedrun-seo — Programmatic SEO Starter Template

**Date:** 2026-07-07
**Status:** Approved

## Purpose

A monorepo starter template with everything pre-configured to launch programmatic SEO sites: clean reusable SEO primitives, i18n, OG image generation, and all crawler-facing files (llms.txt, robots.txt, sitemap, RSS). Fully static (SSG) — deployable to any static host.

## Decisions (locked)

| Decision | Choice |
|---|---|
| Rendering | Fully static (SSG), no adapter |
| pSEO example | Yes — a working `/glossary/[slug]` route from a typed local dataset |
| i18n URL structure | Prefix except default: `/about`, `/fr/about` (`en` default, `fr` example) |
| Translation depth | Everything translatable: UI dictionaries + per-locale content collections with default-locale fallback |
| Lint/format | oxlint replaces ESLint; Prettier remains the sole formatter (astro + tailwind plugins) |
| SEO machinery location | New `packages/seo` workspace package (`@workspace/seo`) |

## Architecture

Existing monorepo shape is kept: pnpm workspaces + Turborepo.

```
apps/web          — Astro 6 + React 19 + Tailwind 4 site
packages/ui       — @workspace/ui (shadcn/base-ui components)  [existing]
packages/seo      — @workspace/seo (reusable SEO primitives)   [new]
```

## 1. Tooling

- **oxlint** at the root via `.oxlintrc.json`; react/react-hooks plugin rules enabled for `packages/ui` and React components. All ESLint dependencies and `eslint.config.js` files removed.
- **Prettier** stays as-is (`.prettierrc` with `prettier-plugin-astro` + `prettier-plugin-tailwindcss`) and formats everything including `.astro`.
- Turbo tasks unchanged: `lint` → oxlint, `format` → prettier, `typecheck` → `astro check` (web) / `tsc --noEmit` (packages), `build` → `astro build`.

## 2. `packages/seo` (`@workspace/seo`)

Reusable, app-agnostic SEO primitives. Each unit has one purpose and a typed interface:

- **`<Seo />`** (`.astro`) — renders the full `<head>` SEO block: title (with site-name template), description, canonical URL, OG + Twitter meta, `hreflang` alternates (only for translations that actually exist), and robots meta. Input: a typed `SeoProps` object; no global state.
- **JSON-LD** — builder functions typed with `schema-dts` (`webSite()`, `organization()`, `article()`, `person()`, `breadcrumbList()`) plus a `<JsonLd />` component that safely serializes into a `<script type="application/ld+json">`.
- **OG images** — Satori + `@resvg/resvg-js`, templates in the ogimagecn component style (a base card template + an article variant with title/author/date), Inter font files bundled in the package. A `createOgImageEndpoint()` factory returns Astro `GET` + `getStaticPaths` for statically prerendered `.png` endpoints.
- **llms.txt** — generator following the llmstxt.org format: site title/summary, then sections (pages, blog posts, glossary terms) built from data the app passes in.
- **robots.txt** — builder producing sitemap reference + explicit allow rules for AI crawlers (GPTBot, ClaudeBot, PerplexityBot, etc.).
- **RSS** — thin per-locale wrapper around `@astrojs/rss`.
- **Sitemap** — no custom code; the app uses official `@astrojs/sitemap` with its i18n configuration (emits hreflang alternates).

Exports mirror `@workspace/ui` style: `./components/*`, `./lib/*`, `./og/*`.

## 3. i18n

- Astro built-in i18n: `defaultLocale: 'en'`, `locales: ['en', 'fr']`, `prefixDefaultLocale: false`.
- Page logic lives once in shared page components (`src/components/pages/*.astro`); route files (`src/pages/...` for `en`, `src/pages/fr/...` for `fr`) are thin ~10-line delegates. (Astro rest params can't sit mid-route, so a single `[...lang]` tree isn't possible for nested routes.)
- `apps/web/src/i18n/`: typed dictionaries (`en.ts`, `fr.ts`, keys checked against a shared type), `useTranslations(locale)` helper, `getLocalePath()`/`getAlternates()` URL helpers.
- Content fallback: if a `fr` entry is missing, the route renders the `en` entry; hreflang alternates are emitted only when a real translation exists.
- Header includes a locale switcher that links to the current page's alternate.

## 4. Content model (`apps/web`)

- **Blog** — MDX content collection, per-locale folders (`src/content/blog/en/`, `src/content/blog/fr/`). Frontmatter: title, description, pubDate, updatedDate, tags, author (reference), draft. Computed reading time. Routes: `/blog` (index, page 2+ at `/blog/page/N` to avoid colliding with post slugs), `/blog/[slug]`, tag filter pages. `Article` JSON-LD + article OG image.
- **Authors** — data collection (`src/content/authors/`): name, bio, avatar, socials. Route: `/authors/[slug]` with `Person` JSON-LD, listing the author's posts.
- **Glossary (pSEO example)** — typed local dataset (`src/data/glossary.ts`) exposed as a content collection. Routes: `/glossary` index + `/glossary/[slug]` term pages with breadcrumbs, related-terms internal linking, per-term OG image. This is the canonical copy-paste pattern for real programmatic sections.
- **Static pages** — landing (hero, features, blog preview, CTA — placeholder brand built from `@workspace/ui` components), about, 404. Shared `BaseLayout` wires `<Seo />`, JSON-LD, header (locale switcher), footer.

## 5. SEO endpoints (all prerendered)

| Path | Source |
|---|---|
| `/sitemap-index.xml` | `@astrojs/sitemap` (i18n-aware) |
| `/robots.txt` | endpoint using `@workspace/seo` robots builder |
| `/llms.txt` | endpoint using `@workspace/seo` llms.txt generator |
| `/rss.xml`, `/fr/rss.xml` | endpoints using `@astrojs/rss` wrapper |
| `/og/**.png` | `createOgImageEndpoint()` per section |

`site` URL configured once in `astro.config.mjs`; a single `src/site.config.ts` holds brand name, default descriptions, social handles — the one place a template user edits first.

## 6. Verification

Quality gate = `turbo lint` + `turbo typecheck` + `turbo build`. The static build fails on broken collection schemas, missing translations referenced by hreflang, or failing OG endpoints — that is the template's safety net. No unit-test framework (kept lean intentionally).

## Out of scope

- CMS integration, analytics, deployment configs (host-agnostic static output).
- oxfmt (revisit when `.astro` support lands).
- Additional locales beyond `en`/`fr` (adding one is mechanical: dictionary file + content folder + config entry).
