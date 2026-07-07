# Programmatic SEO Template Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the existing Astro monorepo into a programmatic-SEO starter: oxlint tooling, a reusable `@workspace/seo` package (meta, JSON-LD, OG images, llms.txt/robots/RSS), en/fr i18n, landing + blog + authors + glossary (pSEO example), and all crawler-facing endpoints — fully static.

**Architecture:** Keep the pnpm + Turborepo shape. Add `packages/seo` with app-agnostic primitives. `apps/web` holds content collections, i18n dictionaries, thin per-locale route files delegating to shared page components, and prerendered endpoints.

**Tech Stack:** Astro 6 (SSG), React 19, Tailwind 4, `@workspace/ui` (shadcn/base-ui), oxlint, Prettier, satori + @resvg/resvg-js, schema-dts, @astrojs/{mdx,sitemap,rss}.

**Verification model:** The spec deliberately adds no unit-test framework. The quality gate per task is `pnpm lint` (oxlint), `pnpm typecheck` (`astro check` / `tsc`), and from Task 12 onward `pnpm build`. Every task ends with a commit.

**Reference spec:** `docs/superpowers/specs/2026-07-07-seo-template-design.md`

---

## File map (what gets created/changed)

```
.oxlintrc.json                                  [new] shared lint config
packages/seo/                                   [new] @workspace/seo
  package.json, tsconfig.json
  src/lib/types.ts                              Alternate type
  src/lib/json-ld.ts                            schema-dts builders
  src/lib/robots.ts                             robots.txt builder + AI crawler list
  src/lib/llmstxt.ts                            llms.txt generator
  src/lib/rss.ts                                @astrojs/rss wrapper
  src/components/Seo.astro                      head meta component
  src/components/JsonLd.astro                   JSON-LD script tag
  src/og/template.ts                            OG node builder + card templates
  src/og/render.ts                              satori + resvg → PNG Response
  src/og/endpoint.ts                            createOgImageEndpoint factory
apps/web/
  astro.config.ts                               [replaces astro.config.mjs] site/i18n/mdx/sitemap
  src/site.config.ts                            brand config (edit-first file)
  src/i18n/{locales.ts,en.ts,fr.ts,index.ts}    typed dictionaries + URL helpers
  src/content.config.ts                         blog/authors/glossary collections
  src/data/glossary.ts                          typed pSEO dataset
  src/content/blog/{en,fr}/*.mdx                sample posts
  src/content/authors/*.yaml                    sample authors
  src/lib/content.ts                            localized queries + fallback
  src/lib/reading-time.ts
  src/layouts/BaseLayout.astro                  [replaces layouts/main.astro]
  src/components/{Header,Footer,LocaleSwitcher,PostCard}.astro
  src/components/pages/*.astro                  8 shared page components
  src/pages/... (en tree) + src/pages/fr/...    thin route files
  src/pages/{robots.txt.ts,llms.txt.ts,rss.xml.ts}
  src/pages/fr/rss.xml.ts
  src/pages/og/site.png.ts
  src/pages/og/blog/[...id].png.ts
  src/pages/og/glossary/[...id].png.ts
README.md                                       rewritten
```

---

### Task 1: Replace ESLint with oxlint

**Files:**
- Create: `.oxlintrc.json`
- Delete: `apps/web/eslint.config.js`, `packages/ui/eslint.config.js`
- Modify: `apps/web/package.json`, `packages/ui/package.json`

- [ ] **Step 1: Create the shared oxlint config at the repo root**

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["typescript", "unicorn", "react", "import"],
  "env": { "browser": true },
  "categories": {
    "correctness": "error",
    "suspicious": "warn"
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/exhaustive-deps": "warn"
  },
  "ignorePatterns": ["**/dist/**", "**/.astro/**"]
}
```

- [ ] **Step 2: Remove ESLint from both packages, add oxlint**

```bash
pnpm --filter web remove @eslint/js eslint eslint-plugin-react-hooks eslint-plugin-react-refresh globals typescript-eslint
pnpm --filter @workspace/ui remove @eslint/js eslint eslint-plugin-react-hooks eslint-plugin-react-refresh globals typescript-eslint
pnpm --filter web add -D oxlint
pnpm --filter @workspace/ui add -D oxlint
rm apps/web/eslint.config.js packages/ui/eslint.config.js
```

- [ ] **Step 3: Point the `lint` scripts at oxlint with the shared config**

In `apps/web/package.json` and `packages/ui/package.json`, replace `"lint": "eslint"` with:

```json
"lint": "oxlint -c ../../.oxlintrc.json ."
```

- [ ] **Step 4: Verify lint runs clean across the workspace**

Run: `pnpm lint`
Expected: turbo runs `lint` in both packages; oxlint reports `0 errors` (warnings acceptable). If oxlint errors on real issues in existing code, fix them (they will be trivial at this stage — the codebase is near-empty).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: replace eslint with oxlint"
```

---

### Task 2: Scaffold `packages/seo`

**Files:**
- Create: `packages/seo/package.json`, `packages/seo/tsconfig.json`, `packages/seo/src/lib/types.ts`

- [ ] **Step 1: Create `packages/seo/package.json`**

```json
{
  "name": "@workspace/seo",
  "version": "0.0.0",
  "type": "module",
  "private": true,
  "scripts": {
    "lint": "oxlint -c ../../.oxlintrc.json .",
    "format": "prettier --write \"**/*.{ts,astro}\"",
    "typecheck": "tsc --noEmit"
  },
  "exports": {
    "./components/*": "./src/components/*.astro",
    "./lib/*": "./src/lib/*.ts",
    "./og/*": "./src/og/*.ts"
  },
  "peerDependencies": {
    "astro": "^6"
  }
}
```

- [ ] **Step 2: Create `packages/seo/tsconfig.json`**

First run `cat packages/ui/tsconfig.json` and mirror its `extends`/structure. Unless it conflicts, use:

```json
{
  "extends": "../../tsconfig.json",
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "types": ["node"]
  },
  "include": ["src/**/*.ts"]
}
```

- [ ] **Step 3: Install dependencies (current versions via pnpm)**

```bash
pnpm --filter @workspace/seo add satori @resvg/resvg-js schema-dts @astrojs/rss @fontsource/inter
pnpm --filter @workspace/seo add -D typescript @types/node oxlint astro
```

Note: `astro` is added as a devDependency to satisfy the peer dep and give `tsc` access to astro types (`APIRoute`).

- [ ] **Step 4: Create `packages/seo/src/lib/types.ts`**

```ts
export interface Alternate {
  hreflang: string;
  href: string;
}
```

- [ ] **Step 5: Verify typecheck + lint pass for the new package**

Run: `pnpm --filter @workspace/seo typecheck && pnpm --filter @workspace/seo lint`
Expected: both exit 0.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(seo): scaffold @workspace/seo package"
```

---

### Task 3: `<Seo />`, `<JsonLd />` and JSON-LD builders

**Files:**
- Create: `packages/seo/src/components/Seo.astro`
- Create: `packages/seo/src/components/JsonLd.astro`
- Create: `packages/seo/src/lib/json-ld.ts`

- [ ] **Step 1: Create `packages/seo/src/lib/json-ld.ts`**

```ts
import type {
  Article,
  BreadcrumbList,
  Organization,
  Person,
  WebSite,
  WithContext,
} from "schema-dts";

const CONTEXT = "https://schema.org" as const;

export function webSite(input: {
  name: string;
  url: string;
  description?: string;
}): WithContext<WebSite> {
  return {
    "@context": CONTEXT,
    "@type": "WebSite",
    name: input.name,
    url: input.url,
    ...(input.description && { description: input.description }),
  };
}

export function organization(input: {
  name: string;
  url: string;
  logo?: string;
  sameAs?: string[];
}): WithContext<Organization> {
  return {
    "@context": CONTEXT,
    "@type": "Organization",
    name: input.name,
    url: input.url,
    ...(input.logo && { logo: input.logo }),
    ...(input.sameAs?.length && { sameAs: input.sameAs }),
  };
}

export function article(input: {
  headline: string;
  description: string;
  url: string;
  datePublished: string;
  dateModified?: string;
  authorName: string;
  authorUrl?: string;
  image?: string;
}): WithContext<Article> {
  return {
    "@context": CONTEXT,
    "@type": "Article",
    headline: input.headline,
    description: input.description,
    mainEntityOfPage: input.url,
    datePublished: input.datePublished,
    dateModified: input.dateModified ?? input.datePublished,
    author: {
      "@type": "Person",
      name: input.authorName,
      ...(input.authorUrl && { url: input.authorUrl }),
    },
    ...(input.image && { image: input.image }),
  };
}

export function person(input: {
  name: string;
  url: string;
  description?: string;
  sameAs?: string[];
}): WithContext<Person> {
  return {
    "@context": CONTEXT,
    "@type": "Person",
    name: input.name,
    url: input.url,
    ...(input.description && { description: input.description }),
    ...(input.sameAs?.length && { sameAs: input.sameAs }),
  };
}

export function breadcrumbList(
  items: Array<{ name: string; url: string }>,
): WithContext<BreadcrumbList> {
  return {
    "@context": CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
```

- [ ] **Step 2: Create `packages/seo/src/components/JsonLd.astro`**

```astro
---
interface Props {
  data: object;
}

const { data } = Astro.props;
// Escape `<` so `</script>` inside string values can't break out of the tag.
const json = JSON.stringify(data).replace(/</g, "\\u003c");
---

<script type="application/ld+json" set:html={json} is:inline />
```

- [ ] **Step 3: Create `packages/seo/src/components/Seo.astro`**

```astro
---
import type { Alternate } from "../lib/types";

interface Props {
  title: string;
  description: string;
  siteName: string;
  canonical: string;
  image?: string;
  type?: "website" | "article";
  locale?: string;
  alternates?: Alternate[];
  noindex?: boolean;
  twitterHandle?: string;
  publishedTime?: string;
  modifiedTime?: string;
}

const {
  title,
  description,
  siteName,
  canonical,
  image,
  type = "website",
  locale = "en",
  alternates = [],
  noindex = false,
  twitterHandle,
  publishedTime,
  modifiedTime,
} = Astro.props;

const fullTitle = title === siteName ? title : `${title} · ${siteName}`;
---

<title>{fullTitle}</title>
<meta name="description" content={description} />
<link rel="canonical" href={canonical} />
{noindex && <meta name="robots" content="noindex, nofollow" />}

{alternates.map((a) => <link rel="alternate" hreflang={a.hreflang} href={a.href} />)}

<meta property="og:type" content={type} />
<meta property="og:title" content={fullTitle} />
<meta property="og:description" content={description} />
<meta property="og:url" content={canonical} />
<meta property="og:site_name" content={siteName} />
<meta property="og:locale" content={locale} />
{image && <meta property="og:image" content={image} />}
{image && <meta property="og:image:width" content="1200" />}
{image && <meta property="og:image:height" content="630" />}
{
  type === "article" && publishedTime && (
    <meta property="article:published_time" content={publishedTime} />
  )
}
{
  type === "article" && modifiedTime && (
    <meta property="article:modified_time" content={modifiedTime} />
  )
}

<meta name="twitter:card" content={image ? "summary_large_image" : "summary"} />
{twitterHandle && <meta name="twitter:site" content={twitterHandle} />}
<meta name="twitter:title" content={fullTitle} />
<meta name="twitter:description" content={description} />
{image && <meta name="twitter:image" content={image} />}
```

- [ ] **Step 4: Verify**

Run: `pnpm --filter @workspace/seo typecheck && pnpm --filter @workspace/seo lint`
Expected: exit 0. (`tsc` only checks `.ts`; the `.astro` components get checked by `astro check` once consumed by the app in Task 11.)

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(seo): Seo head component, JsonLd component, schema-dts builders"
```

---

### Task 4: robots.txt and llms.txt builders

**Files:**
- Create: `packages/seo/src/lib/robots.ts`
- Create: `packages/seo/src/lib/llmstxt.ts`

- [ ] **Step 1: Create `packages/seo/src/lib/robots.ts`**

```ts
/** AI crawlers explicitly allowed so AI search engines can cite the site. */
export const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "CCBot",
] as const;

export interface RobotsOptions {
  sitemapUrl: string;
  disallow?: string[];
  aiCrawlers?: readonly string[];
}

export function buildRobotsTxt(options: RobotsOptions): string {
  const { sitemapUrl, disallow = [], aiCrawlers = AI_CRAWLERS } = options;

  const defaultBlock = [
    "User-agent: *",
    ...(disallow.length ? disallow.map((path) => `Disallow: ${path}`) : ["Disallow:"]),
  ].join("\n");

  const aiBlocks = aiCrawlers.map((bot) => `User-agent: ${bot}\nAllow: /`);

  return [defaultBlock, ...aiBlocks].join("\n\n") + `\n\nSitemap: ${sitemapUrl}\n`;
}
```

- [ ] **Step 2: Create `packages/seo/src/lib/llmstxt.ts`**

Follows the llmstxt.org format: H1 title, blockquote summary, optional detail paragraph, H2 sections of link lists.

```ts
export interface LlmsLink {
  title: string;
  url: string;
  description?: string;
}

export interface LlmsSection {
  name: string;
  links: LlmsLink[];
}

export interface LlmsTxtOptions {
  name: string;
  description: string;
  details?: string;
  sections: LlmsSection[];
}

export function buildLlmsTxt(options: LlmsTxtOptions): string {
  const parts: string[] = [`# ${options.name}`, `> ${options.description}`];

  if (options.details) {
    parts.push(options.details);
  }

  for (const section of options.sections) {
    if (!section.links.length) continue;
    const lines = section.links.map((link) => {
      const desc = link.description ? `: ${link.description}` : "";
      return `- [${link.title}](${link.url})${desc}`;
    });
    parts.push(`## ${section.name}\n\n${lines.join("\n")}`);
  }

  return parts.join("\n\n") + "\n";
}
```

- [ ] **Step 3: Verify**

Run: `pnpm --filter @workspace/seo typecheck && pnpm --filter @workspace/seo lint`
Expected: exit 0.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(seo): robots.txt and llms.txt builders"
```

---

### Task 5: OG image module (satori + resvg)

**Files:**
- Create: `packages/seo/src/og/template.ts`
- Create: `packages/seo/src/og/render.ts`
- Create: `packages/seo/src/og/endpoint.ts`

- [ ] **Step 1: Create `packages/seo/src/og/template.ts`**

Satori accepts React-element-shaped plain objects, so templates are dependency-free `.ts` — no JSX needed. Containers with multiple children must be `display: flex` (satori requirement).

```ts
export type OgChild = OgNode | string | Array<OgNode | string>;

export interface OgNode {
  type: string;
  props: Record<string, unknown> & {
    style?: Record<string, unknown>;
    children?: OgChild;
  };
}

export function el(
  type: string,
  style: Record<string, unknown>,
  children?: OgChild,
): OgNode {
  return { type, props: { style, children } };
}

const PAGE_STYLE = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  padding: "72px 80px",
  backgroundColor: "#09090b",
  backgroundImage: "radial-gradient(circle at 20% 0%, #27272a 0%, #09090b 55%)",
  color: "#fafafa",
  fontFamily: "Inter",
} as const;

export interface SiteCardProps {
  siteName: string;
  tagline: string;
  url: string;
}

/** Default site-wide card: brand name, tagline, URL footer. */
export function siteCard({ siteName, tagline, url }: SiteCardProps): OgNode {
  return el("div", PAGE_STYLE, [
    el(
      "div",
      { display: "flex", flexDirection: "column", gap: "24px", marginTop: "60px" },
      [
        el(
          "div",
          { fontSize: "84px", fontWeight: 700, letterSpacing: "-0.03em" },
          siteName,
        ),
        el(
          "div",
          { fontSize: "36px", color: "#a1a1aa", lineHeight: 1.35 },
          tagline,
        ),
      ],
    ),
    el("div", { fontSize: "28px", color: "#71717a" }, url.replace(/^https?:\/\//, "")),
  ]);
}

export interface ArticleCardProps {
  kicker: string;
  title: string;
  meta: string;
  siteName: string;
}

/** Article/term card: kicker label, big title, meta line, brand footer. */
export function articleCard({ kicker, title, meta, siteName }: ArticleCardProps): OgNode {
  return el("div", PAGE_STYLE, [
    el("div", { display: "flex", flexDirection: "column", gap: "28px" }, [
      el(
        "div",
        {
          fontSize: "26px",
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.14em",
          color: "#818cf8",
        },
        kicker,
      ),
      el(
        "div",
        {
          fontSize: title.length > 60 ? "56px" : "68px",
          fontWeight: 700,
          letterSpacing: "-0.02em",
          lineHeight: 1.12,
        },
        title,
      ),
      el("div", { fontSize: "30px", color: "#a1a1aa" }, meta),
    ]),
    el(
      "div",
      { display: "flex", justifyContent: "space-between", fontSize: "28px", color: "#71717a" },
      [el("div", { fontWeight: 700, color: "#fafafa" }, siteName), el("div", {}, "")],
    ),
  ]);
}
```

- [ ] **Step 2: Create `packages/seo/src/og/render.ts`**

Fonts come from `@fontsource/inter`'s `.woff` files (satori supports woff, not woff2), resolved from node_modules at build time — no font files committed to the repo.

```ts
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";
import type { OgNode } from "./template";

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

const require = createRequire(import.meta.url);

interface FontEntry {
  name: string;
  data: Buffer;
  weight: 400 | 700;
  style: "normal";
}

let fontsPromise: Promise<FontEntry[]> | undefined;

function loadFonts(): Promise<FontEntry[]> {
  fontsPromise ??= Promise.all([
    readFile(require.resolve("@fontsource/inter/files/inter-latin-400-normal.woff")),
    readFile(require.resolve("@fontsource/inter/files/inter-latin-700-normal.woff")),
  ]).then(([regular, bold]) => [
    { name: "Inter", data: regular, weight: 400, style: "normal" },
    { name: "Inter", data: bold, weight: 700, style: "normal" },
  ]);
  return fontsPromise;
}

export async function renderOgImage(node: OgNode): Promise<Response> {
  const svg = await satori(node as unknown as Parameters<typeof satori>[0], {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: await loadFonts(),
  });
  const png = new Resvg(svg).render().asPng();
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
```

- [ ] **Step 3: Create `packages/seo/src/og/endpoint.ts`**

```ts
import type { APIRoute } from "astro";
import { renderOgImage } from "./render";
import type { OgNode } from "./template";

export interface OgPath<P> {
  params: Record<string, string | undefined>;
  props: P;
}

export interface OgEndpointOptions<P> {
  /** Enumerate every image to prerender (same shape as getStaticPaths results). */
  paths: () => Array<OgPath<P>> | Promise<Array<OgPath<P>>>;
  /** Build the satori node tree for one image. */
  template: (props: P) => OgNode;
}

/**
 * Factory for statically prerendered OG image endpoints.
 * Usage in a route file like `src/pages/og/blog/[...id].png.ts`:
 *   export const { getStaticPaths, GET } = createOgImageEndpoint({ paths, template });
 */
export function createOgImageEndpoint<P>(options: OgEndpointOptions<P>): {
  getStaticPaths: () => Array<OgPath<P>> | Promise<Array<OgPath<P>>>;
  GET: APIRoute;
} {
  return {
    getStaticPaths: () => options.paths(),
    GET: ({ props }) => renderOgImage(options.template(props as P)),
  };
}
```

- [ ] **Step 4: Verify**

Run: `pnpm --filter @workspace/seo typecheck && pnpm --filter @workspace/seo lint`
Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(seo): satori OG image templates, renderer, and endpoint factory"
```

---

### Task 6: RSS wrapper

**Files:**
- Create: `packages/seo/src/lib/rss.ts`

- [ ] **Step 1: Create `packages/seo/src/lib/rss.ts`**

```ts
import rss, { type RSSFeedItem } from "@astrojs/rss";

export type { RSSFeedItem };

export interface FeedOptions {
  title: string;
  description: string;
  site: string | URL;
  /** RSS <language> value, e.g. "en" or "fr". */
  language: string;
  items: RSSFeedItem[];
}

export function buildFeed(options: FeedOptions): Promise<Response> {
  return rss({
    title: options.title,
    description: options.description,
    site: options.site,
    items: options.items,
    customData: `<language>${options.language}</language>`,
  });
}
```

- [ ] **Step 2: Verify**

Run: `pnpm --filter @workspace/seo typecheck && pnpm --filter @workspace/seo lint`
Expected: exit 0.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat(seo): per-locale RSS feed wrapper"
```

---

### Task 7: App dependencies, site config, Astro config (i18n + sitemap + MDX)

**Files:**
- Create: `apps/web/src/site.config.ts`
- Create: `apps/web/astro.config.ts`
- Delete: `apps/web/astro.config.mjs`
- Modify: `apps/web/package.json` (via pnpm)

- [ ] **Step 1: Install app dependencies**

```bash
pnpm --filter web add @workspace/seo@workspace:* @astrojs/mdx @astrojs/sitemap @fontsource-variable/inter
```

- [ ] **Step 2: Create `apps/web/src/site.config.ts`** — the one file a template user edits first

```ts
/**
 * Site-wide configuration. Edit this first when starting a new project.
 * Locale-dependent text (descriptions, taglines) lives in src/i18n/.
 */
export const SITE = {
  /** Production origin, no trailing slash. Used for canonicals, sitemap, OG URLs. */
  url: "https://speedrun-seo.example.com",
  name: "Speedrun",
  twitterHandle: "@speedrun",
} as const;
```

- [ ] **Step 3: Replace `astro.config.mjs` with `astro.config.ts`**

```bash
rm apps/web/astro.config.mjs
```

Create `apps/web/astro.config.ts`:

```ts
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { SITE } from "./src/site.config";

export default defineConfig({
  site: SITE.url,
  i18n: {
    defaultLocale: "en",
    locales: ["en", "fr"],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    react(),
    mdx(),
    sitemap({
      i18n: {
        defaultLocale: "en",
        locales: { en: "en", fr: "fr" },
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
```

- [ ] **Step 4: Verify the dev server still boots with the old pages**

Run: `pnpm --filter web exec astro check`
Expected: exit 0 (existing `index.astro`/`main.astro` untouched so far).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(web): site config, i18n routing, sitemap and mdx integrations"
```

---

### Task 8: i18n module (locales, dictionaries, URL helpers)

**Files:**
- Create: `apps/web/src/i18n/locales.ts`
- Create: `apps/web/src/i18n/en.ts`
- Create: `apps/web/src/i18n/fr.ts`
- Create: `apps/web/src/i18n/index.ts`

- [ ] **Step 1: Create `apps/web/src/i18n/locales.ts`**

```ts
export const locales = ["en", "fr"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
```

- [ ] **Step 2: Create `apps/web/src/i18n/en.ts`**

```ts
export const en = {
  "site.description":
    "An Astro starter template with everything wired for programmatic SEO: i18n, OG images, llms.txt, sitemaps, RSS and clean reusable primitives.",
  "site.tagline": "Ship programmatic SEO sites at speed",

  "nav.home": "Home",
  "nav.blog": "Blog",
  "nav.glossary": "Glossary",
  "nav.about": "About",

  "footer.rights": "All rights reserved.",

  "home.hero.badge": "Open source starter",
  "home.hero.title": "Programmatic SEO, minus the setup",
  "home.hero.subtitle":
    "Landing, blog, authors, glossary, i18n, OG images, llms.txt, sitemap and RSS — pre-wired, typed and reusable.",
  "home.hero.cta": "Read the blog",
  "home.hero.secondary": "Browse the glossary",

  "home.features.title": "Everything a crawler wants to see",
  "home.features.i18n.title": "Multilingual by default",
  "home.features.i18n.description":
    "Prefix-except-default URLs, hreflang alternates and content fallback, all typed.",
  "home.features.og.title": "OG images at build time",
  "home.features.og.description":
    "Satori-powered social cards generated per page. No external service.",
  "home.features.files.title": "SEO files included",
  "home.features.files.description":
    "llms.txt, robots.txt, i18n sitemap and per-locale RSS out of the box.",

  "home.blog.title": "Latest from the blog",
  "home.blog.viewAll": "View all posts",

  "home.cta.title": "Start your next SEO site from here",
  "home.cta.subtitle":
    "Clone the template, edit one config file, delete the sample content and go.",
  "home.cta.button": "Get started",

  "blog.title": "Blog",
  "blog.description":
    "Guides and notes on programmatic SEO, internationalization and content engineering.",
  "blog.readingTime": "min read",
  "blog.updated": "Updated",
  "blog.by": "By",
  "blog.newer": "Newer posts",
  "blog.older": "Older posts",
  "blog.taggedWith": "Posts tagged",

  "authors.postsBy": "Posts by",

  "glossary.title": "Glossary",
  "glossary.description":
    "Programmatic SEO terms, explained simply. This section is the template's example programmatic route.",
  "glossary.related": "Related terms",
  "glossary.back": "All terms",

  "about.title": "About",
  "about.description": "What this template is and how to use it.",
  "about.p1":
    "Speedrun is a starter template for programmatic SEO sites built with Astro. It ships a landing page, a blog with authors, a glossary generated from a typed dataset, and every crawler-facing file a modern site needs.",
  "about.p2":
    "All SEO primitives — meta tags, hreflang, JSON-LD, OG images, llms.txt, robots.txt, sitemap and RSS — live in a reusable workspace package, so adding a new programmatic section means writing a dataset and a route, nothing else.",
  "about.p3":
    "To make it yours: edit src/site.config.ts, replace the sample content in src/content and src/data, and adjust the dictionaries in src/i18n.",

  "notFound.title": "Page not found",
  "notFound.body": "The page you are looking for does not exist or has been moved.",
  "notFound.home": "Back to home",
} as const;
```

- [ ] **Step 3: Create `apps/web/src/i18n/fr.ts`**

```ts
import type { en } from "./en";

export const fr: Record<keyof typeof en, string> = {
  "site.description":
    "Un template Astro avec tout le nécessaire pour le SEO programmatique : i18n, images OG, llms.txt, sitemaps, RSS et des primitives propres et réutilisables.",
  "site.tagline": "Lancez des sites SEO programmatiques à toute vitesse",

  "nav.home": "Accueil",
  "nav.blog": "Blog",
  "nav.glossary": "Glossaire",
  "nav.about": "À propos",

  "footer.rights": "Tous droits réservés.",

  "home.hero.badge": "Starter open source",
  "home.hero.title": "Le SEO programmatique, sans la configuration",
  "home.hero.subtitle":
    "Landing, blog, auteurs, glossaire, i18n, images OG, llms.txt, sitemap et RSS — pré-câblés, typés et réutilisables.",
  "home.hero.cta": "Lire le blog",
  "home.hero.secondary": "Parcourir le glossaire",

  "home.features.title": "Tout ce qu'un crawler veut voir",
  "home.features.i18n.title": "Multilingue par défaut",
  "home.features.i18n.description":
    "URLs préfixées sauf langue par défaut, alternates hreflang et fallback de contenu, le tout typé.",
  "home.features.og.title": "Images OG générées au build",
  "home.features.og.description":
    "Des cartes sociales générées par Satori pour chaque page. Aucun service externe.",
  "home.features.files.title": "Fichiers SEO inclus",
  "home.features.files.description":
    "llms.txt, robots.txt, sitemap i18n et RSS par langue, prêts à l'emploi.",

  "home.blog.title": "Derniers articles",
  "home.blog.viewAll": "Voir tous les articles",

  "home.cta.title": "Démarrez votre prochain site SEO ici",
  "home.cta.subtitle":
    "Clonez le template, éditez un fichier de config, supprimez le contenu d'exemple et lancez-vous.",
  "home.cta.button": "Commencer",

  "blog.title": "Blog",
  "blog.description":
    "Guides et notes sur le SEO programmatique, l'internationalisation et l'ingénierie de contenu.",
  "blog.readingTime": "min de lecture",
  "blog.updated": "Mis à jour le",
  "blog.by": "Par",
  "blog.newer": "Articles récents",
  "blog.older": "Articles plus anciens",
  "blog.taggedWith": "Articles tagués",

  "authors.postsBy": "Articles de",

  "glossary.title": "Glossaire",
  "glossary.description":
    "Les termes du SEO programmatique, expliqués simplement. Cette section est l'exemple de route programmatique du template.",
  "glossary.related": "Termes liés",
  "glossary.back": "Tous les termes",

  "about.title": "À propos",
  "about.description": "Ce qu'est ce template et comment l'utiliser.",
  "about.p1":
    "Speedrun est un template de démarrage pour sites SEO programmatiques construit avec Astro. Il inclut une landing page, un blog avec auteurs, un glossaire généré depuis un dataset typé, et tous les fichiers destinés aux crawlers.",
  "about.p2":
    "Toutes les primitives SEO — balises meta, hreflang, JSON-LD, images OG, llms.txt, robots.txt, sitemap et RSS — vivent dans un package réutilisable : ajouter une section programmatique se résume à écrire un dataset et une route.",
  "about.p3":
    "Pour vous l'approprier : éditez src/site.config.ts, remplacez le contenu d'exemple dans src/content et src/data, et ajustez les dictionnaires dans src/i18n.",

  "notFound.title": "Page introuvable",
  "notFound.body": "La page que vous cherchez n'existe pas ou a été déplacée.",
  "notFound.home": "Retour à l'accueil",
};
```

- [ ] **Step 4: Create `apps/web/src/i18n/index.ts`**

```ts
import { en } from "./en";
import { fr } from "./fr";
import { defaultLocale, type Locale } from "./locales";

export { defaultLocale, locales, type Locale } from "./locales";

const dictionaries: Record<Locale, Record<MessageKey, string>> = { en, fr };

export type Dictionary = typeof en;
export type MessageKey = keyof Dictionary;

export function useTranslations(locale: Locale) {
  return function t(key: MessageKey): string {
    return dictionaries[locale][key] ?? dictionaries[defaultLocale][key];
  };
}

/** Build a locale-aware path: localePath("fr", "blog/post") → "/fr/blog/post/". */
export function localePath(locale: Locale, path = ""): string {
  const clean = path.replace(/^\/+|\/+$/g, "");
  const prefix = locale === defaultLocale ? "" : `/${locale}`;
  if (!clean) return `${prefix}/`;
  return `${prefix}/${clean}/`;
}

export interface AlternateLink {
  hreflang: string;
  href: string;
}

/**
 * hreflang alternates for a page. Only pass locales where a real translation
 * exists — fallback-rendered pages must not appear as alternates.
 * Adds x-default pointing at the default locale when available.
 */
export function getAlternates(
  path: string,
  availableLocales: readonly Locale[],
  siteUrl: string,
): AlternateLink[] {
  const alternates: AlternateLink[] = availableLocales.map((locale) => ({
    hreflang: locale,
    href: new URL(localePath(locale, path), siteUrl).href,
  }));
  if (availableLocales.includes(defaultLocale)) {
    alternates.push({
      hreflang: "x-default",
      href: new URL(localePath(defaultLocale, path), siteUrl).href,
    });
  }
  return alternates;
}
```

- [ ] **Step 5: Verify**

Run: `pnpm --filter web exec astro check && pnpm --filter web lint`
Expected: exit 0. The `Record<keyof typeof en, string>` annotation on `fr` makes a missing or misspelled key a type error — that is the guardrail for adding locales.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(web): typed i18n dictionaries and locale-aware URL helpers"
```

---

### Task 9: Content collections and sample content

**Files:**
- Create: `apps/web/src/data/glossary.ts`
- Create: `apps/web/src/content.config.ts`
- Create: `apps/web/src/content/authors/jane-doe.yaml`, `apps/web/src/content/authors/alex-martin.yaml`
- Create: `apps/web/src/content/blog/en/*.mdx` (3 posts), `apps/web/src/content/blog/fr/*.mdx` (2 translations)

- [ ] **Step 1: Create `apps/web/src/data/glossary.ts`** — the typed pSEO dataset

```ts
import type { Locale } from "../i18n/locales";

export interface GlossaryContent {
  term: string;
  definition: string;
  /** Longer explanation; paragraphs separated by blank lines. */
  body: string;
}

export interface GlossaryTermData {
  slug: string;
  /** Slugs of related terms, used for internal linking. */
  related: string[];
  i18n: { en: GlossaryContent } & Partial<Record<Locale, GlossaryContent>>;
}

export const glossaryTerms: GlossaryTermData[] = [
  {
    slug: "programmatic-seo",
    related: ["crawl-budget", "canonical-url"],
    i18n: {
      en: {
        term: "Programmatic SEO",
        definition:
          "Generating large numbers of search-optimized pages from structured data and templates instead of writing each page by hand.",
        body: "Programmatic SEO turns a dataset into a page set. A template defines the layout and SEO plumbing once; each row of data becomes a URL targeting a specific long-tail query.\n\nThe craft is in the data quality and internal linking, not the template. Thin, near-duplicate pages get filtered out by search engines, so every generated page needs real, differentiated content.\n\nThis glossary is itself a programmatic section: every term page is generated from a typed TypeScript dataset at build time.",
      },
      fr: {
        term: "SEO programmatique",
        definition:
          "Générer un grand nombre de pages optimisées pour la recherche à partir de données structurées et de templates, au lieu d'écrire chaque page à la main.",
        body: "Le SEO programmatique transforme un dataset en un ensemble de pages. Un template définit la mise en page et la plomberie SEO une seule fois ; chaque ligne de données devient une URL ciblant une requête de longue traîne.\n\nLe savoir-faire réside dans la qualité des données et le maillage interne, pas dans le template. Les pages minces et quasi identiques sont filtrées par les moteurs de recherche.\n\nCe glossaire est lui-même une section programmatique : chaque page de terme est générée au build depuis un dataset TypeScript typé.",
      },
    },
  },
  {
    slug: "hreflang",
    related: ["canonical-url"],
    i18n: {
      en: {
        term: "hreflang",
        definition:
          "An HTML attribute that tells search engines which language and regional versions of a page exist, so users get the right one.",
        body: "hreflang annotations link every translation of a page to every other, forming a closed group. Each page must list itself plus all alternates, and the alternates must link back.\n\nAn x-default entry tells engines which version to serve when no language matches. Broken hreflang groups (missing return links, pointing at redirects) are silently ignored, which makes them a common invisible failure.\n\nIn this template, hreflang links are emitted only for translations that actually exist — fallback-rendered pages are excluded.",
      },
      fr: {
        term: "hreflang",
        definition:
          "Un attribut HTML qui indique aux moteurs de recherche quelles versions linguistiques et régionales d'une page existent.",
        body: "Les annotations hreflang relient chaque traduction d'une page à toutes les autres, formant un groupe fermé. Chaque page doit se lister elle-même plus toutes ses alternatives, et celles-ci doivent pointer en retour.\n\nUne entrée x-default indique la version à servir quand aucune langue ne correspond. Les groupes hreflang cassés sont ignorés silencieusement.\n\nDans ce template, les liens hreflang ne sont émis que pour les traductions qui existent réellement.",
      },
    },
  },
  {
    slug: "canonical-url",
    related: ["hreflang", "crawl-budget"],
    i18n: {
      en: {
        term: "Canonical URL",
        definition:
          "The single URL a search engine should treat as the authoritative version of a page when duplicates or near-duplicates exist.",
        body: "A rel=canonical link consolidates ranking signals onto one URL when the same content is reachable at several addresses — with and without trailing slash, with tracking parameters, or as an untranslated locale fallback.\n\nCanonicals are hints, not directives: engines can override them when signals disagree. Keeping internal links, sitemaps and canonicals consistent is what makes them stick.\n\nThis template sets a self-referencing canonical on every page, and points locale-fallback pages at the default-locale original.",
      },
      fr: {
        term: "URL canonique",
        definition:
          "L'URL unique qu'un moteur de recherche doit considérer comme la version de référence d'une page quand des doublons existent.",
        body: "Un lien rel=canonical consolide les signaux de positionnement sur une seule URL quand le même contenu est accessible à plusieurs adresses.\n\nLes canoniques sont des indications, pas des directives : les moteurs peuvent les ignorer si les signaux se contredisent. La cohérence entre liens internes, sitemaps et canoniques est ce qui les rend efficaces.\n\nCe template définit une canonique auto-référente sur chaque page, et fait pointer les pages de fallback de langue vers l'original.",
      },
    },
  },
  {
    slug: "og-image",
    related: ["programmatic-seo"],
    i18n: {
      en: {
        term: "OG image",
        definition:
          "The preview image shown when a page is shared on social platforms and chat apps, declared via the og:image meta tag.",
        body: "Open Graph images are the thumbnail of your page everywhere links unfurl: social feeds, Slack, iMessage, search features. Pages with specific, legible OG images get measurably more clicks than generic ones.\n\nAt programmatic scale, OG images must be generated, not designed one-by-one. This template renders them at build time with satori from typed templates — every blog post and glossary term gets its own card, with zero runtime cost.",
      },
    },
  },
  {
    slug: "llms-txt",
    related: ["crawl-budget"],
    i18n: {
      en: {
        term: "llms.txt",
        definition:
          "A proposed standard file at /llms.txt that gives large language models a curated, markdown-formatted map of a site's important content.",
        body: "Where robots.txt tells crawlers what they may fetch, llms.txt tells language models what is worth reading: a title, a summary, and organized lists of key URLs with one-line descriptions.\n\nAI assistants and search products increasingly use it to ground answers and citations. It costs one generated file and may win disproportionate visibility in AI surfaces.\n\nThis template generates llms.txt at build time from the same collections that feed the sitemap, so it never goes stale.",
      },
    },
  },
  {
    slug: "crawl-budget",
    related: ["programmatic-seo", "canonical-url"],
    i18n: {
      en: {
        term: "Crawl budget",
        definition:
          "The number of URLs a search engine will fetch from a site in a given period, determined by crawl capacity and perceived value.",
        body: "Every site gets a finite amount of crawler attention. Large programmatic sites can exhaust it on duplicate, thin or parameter-generated URLs, leaving real pages undiscovered.\n\nDefenses are structural: clean URL spaces, accurate sitemaps, consistent canonicals, and internal links that concentrate on pages that matter.\n\nBecause this template is fully static with an explicit sitemap and no parameterized routes, its crawl surface is exactly its page set.",
      },
      fr: {
        term: "Budget de crawl",
        definition:
          "Le nombre d'URLs qu'un moteur de recherche explorera sur un site pendant une période donnée.",
        body: "Chaque site reçoit une attention finie des crawlers. Les grands sites programmatiques peuvent l'épuiser sur des URLs dupliquées ou minces, laissant les vraies pages non découvertes.\n\nLes défenses sont structurelles : espaces d'URL propres, sitemaps exacts, canoniques cohérentes et maillage interne concentré sur les pages importantes.\n\nComme ce template est entièrement statique avec un sitemap explicite, sa surface de crawl correspond exactement à son ensemble de pages.",
      },
    },
  },
];
```

- [ ] **Step 2: Create `apps/web/src/content.config.ts`**

```ts
import { defineCollection, reference } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { glossaryTerms } from "./data/glossary";
import { locales } from "./i18n/locales";

const blog = defineCollection({
  loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    author: reference("authors"),
    draft: z.boolean().default(false),
  }),
});

const authors = defineCollection({
  loader: glob({ pattern: "*.yaml", base: "./src/content/authors" }),
  schema: z.object({
    name: z.string(),
    role: z.string(),
    bio: z.object({ en: z.string(), fr: z.string().optional() }),
    socials: z
      .object({
        twitter: z.string().url().optional(),
        github: z.string().url().optional(),
        website: z.string().url().optional(),
      })
      .default({}),
  }),
});

/**
 * The pSEO example: entries come from a typed TS dataset, one entry per
 * (locale, term) pair that actually has content. Entry id: "<locale>/<slug>".
 */
const glossary = defineCollection({
  loader: () =>
    glossaryTerms.flatMap((term) =>
      locales.flatMap((locale) => {
        const content = term.i18n[locale];
        if (!content) return [];
        return [
          {
            id: `${locale}/${term.slug}`,
            slug: term.slug,
            locale,
            term: content.term,
            definition: content.definition,
            body: content.body,
            related: term.related,
          },
        ];
      }),
    ),
  schema: z.object({
    slug: z.string(),
    locale: z.enum(["en", "fr"]),
    term: z.string(),
    definition: z.string(),
    body: z.string(),
    related: z.array(z.string()),
  }),
});

export const collections = { blog, authors, glossary };
```

- [ ] **Step 3: Create the author files**

`apps/web/src/content/authors/jane-doe.yaml`:

```yaml
name: Jane Doe
role: Founding Engineer
bio:
  en: Jane builds content systems and writes about programmatic SEO at scale.
  fr: Jane construit des systèmes de contenu et écrit sur le SEO programmatique à grande échelle.
socials:
  twitter: https://twitter.com/janedoe
  github: https://github.com/janedoe
```

`apps/web/src/content/authors/alex-martin.yaml`:

```yaml
name: Alex Martin
role: Growth Engineer
bio:
  en: Alex works on internationalization and technical SEO for content-heavy products.
socials:
  website: https://alexmartin.example.com
```

- [ ] **Step 4: Create the English posts**

`apps/web/src/content/blog/en/what-is-programmatic-seo.mdx`:

```mdx
---
title: "What is programmatic SEO, actually?"
description: "A plain-language explanation of programmatic SEO, when it works, when it backfires, and what the tooling needs to look like."
pubDate: 2026-06-15
tags: ["programmatic-seo", "strategy"]
author: jane-doe
---

Programmatic SEO means generating pages from data instead of writing them one at a time. A flight-search site does not write a page for every city pair by hand — a template plus a dataset produces them all.

## When it works

It works when three things are true: the dataset is genuinely useful, each generated page answers a query someone actually types, and the pages differ in substance, not just in the slug.

## When it backfires

It backfires when pages are thin. Search engines demote templates filled with swapped-out nouns and no real information. The failure mode is not a penalty — it is silence: pages that never rank and burn crawl budget.

## What this template gives you

The unglamorous plumbing: typed datasets, locale-aware routes, hreflang, canonical URLs, sitemaps, OG images and llms.txt, all generated at build time. The part you bring is the data worth publishing.
```

`apps/web/src/content/blog/en/internal-linking-at-scale.mdx`:

```mdx
---
title: "Internal linking at scale without spreadsheets"
description: "How to encode internal linking rules in your dataset so every generated page links to the right neighbors automatically."
pubDate: 2026-06-24
tags: ["programmatic-seo", "internal-linking"]
author: alex-martin
---

Internal links are how crawlers discover pages and how authority flows between them. On a hand-written site you place them by feel. On a programmatic site, they must be a property of the data.

## Encode relationships, not links

Store relationships in the dataset — "related terms", "same category", "next step" — and let the template render them as links. This template's glossary does exactly that with a `related` array on each term.

## Hubs and spokes

Index pages are hubs: they link to every entry in a section. Entry pages are spokes: they link back to the hub and sideways to related entries. That triangle is enough structure for a crawler to find everything in two hops.

## Avoid orphans mechanically

A page with no inbound links is invisible. When links derive from data, an orphan is a data bug you can catch at build time, not an audit finding six months later.
```

`apps/web/src/content/blog/en/og-images-that-get-clicks.mdx`:

```mdx
---
title: "OG images that get clicks, generated at build time"
description: "Why per-page social cards beat a generic banner, and how satori makes generating thousands of them free."
pubDate: 2026-07-01
updatedDate: 2026-07-05
tags: ["og-images", "tooling"]
author: jane-doe
---

When a link unfurls in a feed or a chat, the image does most of the work. A generic site-wide banner tells the reader nothing; a card with the page's actual title gives them a reason to click.

## The economics changed

Per-page images used to mean a headless browser farm or a paid API. Satori changed that: it renders JSX-shaped templates straight to SVG, and resvg turns SVG into PNG — fast enough to run for every page on every build.

## Keep templates typed

This template treats OG cards like any other component: typed props, versioned in git, previewed locally. The blog post you are reading has its own card at `/og/blog/en/og-images-that-get-clicks.png`, generated from its frontmatter.

## One rule of thumb

Design for the 300-pixel thumbnail, not the 1200-pixel canvas. If the title is not legible in a feed, the card failed.
```

- [ ] **Step 5: Create the French translations (2 of 3 — the third demonstrates fallback)**

`apps/web/src/content/blog/fr/what-is-programmatic-seo.mdx`:

```mdx
---
title: "C'est quoi, le SEO programmatique ?"
description: "Une explication simple du SEO programmatique : quand ça marche, quand ça se retourne contre vous, et à quoi doit ressembler l'outillage."
pubDate: 2026-06-15
tags: ["programmatic-seo", "strategy"]
author: jane-doe
---

Le SEO programmatique consiste à générer des pages à partir de données plutôt que de les écrire une par une. Un comparateur de vols n'écrit pas une page pour chaque paire de villes à la main — un template plus un dataset les produit toutes.

## Quand ça marche

Ça marche quand trois conditions sont réunies : le dataset est réellement utile, chaque page générée répond à une requête que quelqu'un tape vraiment, et les pages diffèrent sur le fond, pas seulement dans le slug.

## Quand ça se retourne contre vous

Ça échoue quand les pages sont minces. Les moteurs de recherche rétrogradent les templates remplis de noms interchangés sans information réelle. Le mode d'échec n'est pas une pénalité — c'est le silence.

## Ce que ce template vous apporte

La plomberie ingrate : datasets typés, routes localisées, hreflang, URLs canoniques, sitemaps, images OG et llms.txt, tous générés au build. Ce que vous apportez, ce sont des données qui méritent d'être publiées.
```

`apps/web/src/content/blog/fr/og-images-that-get-clicks.mdx`:

```mdx
---
title: "Des images OG qui font cliquer, générées au build"
description: "Pourquoi des cartes sociales par page battent une bannière générique, et comment satori rend leur génération gratuite."
pubDate: 2026-07-01
updatedDate: 2026-07-05
tags: ["og-images", "tooling"]
author: jane-doe
---

Quand un lien se déplie dans un fil ou une conversation, l'image fait l'essentiel du travail. Une bannière générique ne dit rien au lecteur ; une carte avec le vrai titre de la page lui donne une raison de cliquer.

## L'économie a changé

Les images par page exigeaient autrefois une ferme de navigateurs headless ou une API payante. Satori a changé la donne : il rend des templates typés directement en SVG, et resvg convertit le SVG en PNG — assez vite pour tourner à chaque build.

## Des templates typés

Ce template traite les cartes OG comme n'importe quel composant : props typées, versionnées dans git, prévisualisables en local.

## Une règle simple

Concevez pour la vignette de 300 pixels, pas pour le canevas de 1200. Si le titre n'est pas lisible dans un fil, la carte a échoué.
```

- [ ] **Step 6: Verify collections load**

Run: `pnpm --filter web exec astro check`
Expected: exit 0, no schema errors. (Collections are not yet consumed by pages; `astro check` still validates `content.config.ts` types.)

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat(web): blog/authors/glossary collections with sample localized content"
```

---

### Task 10: Localized content helpers

**Files:**
- Create: `apps/web/src/lib/content.ts`
- Create: `apps/web/src/lib/reading-time.ts`
- Delete: `apps/web/src/lib/.gitkeep`

- [ ] **Step 1: Create `apps/web/src/lib/reading-time.ts`**

```ts
const WORDS_PER_MINUTE = 200;

export function readingTime(text: string): number {
  const words = text.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}
```

- [ ] **Step 2: Create `apps/web/src/lib/content.ts`**

```ts
import { getCollection, type CollectionEntry } from "astro:content";
import { defaultLocale, locales, type Locale } from "../i18n/locales";

/** Split a per-locale entry id like "en/my-post" into its parts. */
export function parseId(id: string): { locale: Locale; slug: string } {
  const [locale, ...rest] = id.split("/");
  return { locale: locale as Locale, slug: rest.join("/") };
}

async function publishedPosts(): Promise<CollectionEntry<"blog">[]> {
  return (await getCollection("blog")).filter((entry) => !entry.data.draft);
}

/**
 * Posts for a locale, newest first. Untranslated posts fall back to the
 * default-locale entry, so every locale sees the full post list.
 */
export async function getPosts(locale: Locale): Promise<CollectionEntry<"blog">[]> {
  const all = await publishedPosts();
  const bySlug = new Map<string, CollectionEntry<"blog">>();
  for (const entry of all) {
    if (parseId(entry.id).locale === defaultLocale) {
      bySlug.set(parseId(entry.id).slug, entry);
    }
  }
  if (locale !== defaultLocale) {
    for (const entry of all) {
      if (parseId(entry.id).locale === locale) {
        bySlug.set(parseId(entry.id).slug, entry);
      }
    }
  }
  return [...bySlug.values()].sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  );
}

/** Locales in which a real (non-fallback) translation of a post exists. */
export async function getPostLocales(slug: string): Promise<Locale[]> {
  const all = await publishedPosts();
  return locales.filter((locale) => all.some((entry) => entry.id === `${locale}/${slug}`));
}

/** All tags used by a locale's posts (fallback included), with counts. */
export async function getTags(locale: Locale): Promise<Map<string, number>> {
  const posts = await getPosts(locale);
  const tags = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.data.tags) {
      tags.set(tag, (tags.get(tag) ?? 0) + 1);
    }
  }
  return tags;
}

/** Glossary entries for a locale, alphabetical, with default-locale fallback. */
export async function getGlossaryEntries(
  locale: Locale,
): Promise<CollectionEntry<"glossary">[]> {
  const all = await getCollection("glossary");
  const bySlug = new Map<string, CollectionEntry<"glossary">>();
  for (const entry of all) {
    if (entry.data.locale === defaultLocale) bySlug.set(entry.data.slug, entry);
  }
  if (locale !== defaultLocale) {
    for (const entry of all) {
      if (entry.data.locale === locale) bySlug.set(entry.data.slug, entry);
    }
  }
  return [...bySlug.values()].sort((a, b) => a.data.term.localeCompare(b.data.term));
}

/** Locales in which a real glossary translation exists. */
export async function getGlossaryLocales(slug: string): Promise<Locale[]> {
  const all = await getCollection("glossary");
  return locales.filter((locale) =>
    all.some((entry) => entry.data.locale === locale && entry.data.slug === slug),
  );
}
```

- [ ] **Step 3: Verify**

Run: `pnpm --filter web exec astro check && pnpm --filter web lint`
Expected: exit 0.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(web): localized content queries with default-locale fallback"
```

---

### Task 11: BaseLayout and shared chrome (Header, Footer, LocaleSwitcher, PostCard)

**Files:**
- Create: `apps/web/src/styles/global.css`
- Create: `apps/web/src/layouts/BaseLayout.astro`
- Create: `apps/web/src/components/Header.astro`
- Create: `apps/web/src/components/LocaleSwitcher.astro`
- Create: `apps/web/src/components/Footer.astro`
- Create: `apps/web/src/components/PostCard.astro`
- Delete: `apps/web/src/components/.gitkeep`

Note: `apps/web/src/layouts/main.astro` and `src/pages/index.astro` are replaced in Task 12 — leave them untouched here so the app keeps building.

- [ ] **Step 1: Add the typography plugin and app-level stylesheet**

```bash
pnpm --filter web add -D @tailwindcss/typography
```

Create `apps/web/src/styles/global.css`:

```css
@import "@workspace/ui/globals.css";
@plugin "@tailwindcss/typography";
```

- [ ] **Step 2: Create `apps/web/src/layouts/BaseLayout.astro`**

```astro
---
import "../styles/global.css";
import "@fontsource-variable/inter";
import JsonLd from "@workspace/seo/components/JsonLd";
import Seo from "@workspace/seo/components/Seo";
import { webSite } from "@workspace/seo/lib/json-ld";
import type { Alternate } from "@workspace/seo/lib/types";
import Footer from "../components/Footer.astro";
import Header from "../components/Header.astro";
import { defaultLocale, locales, useTranslations, type Locale } from "../i18n";
import { SITE } from "../site.config";

export interface Props {
  locale: Locale;
  title: string;
  description: string;
  /** Current path without locale prefix (e.g. "blog/my-post"), for the locale switcher. */
  switcherPath: string;
  /** Locales where a real translation of this page exists (drives the switcher). */
  availableLocales?: Locale[];
  alternates?: Alternate[];
  image?: string;
  type?: "website" | "article";
  /** Override the self-referencing canonical (used by locale-fallback pages). */
  canonical?: string;
  noindex?: boolean;
  publishedTime?: string;
  modifiedTime?: string;
  jsonLd?: object[];
}

const {
  locale,
  title,
  description,
  switcherPath,
  availableLocales = [...locales],
  alternates = [],
  image = new URL("/og/site.png", SITE.url).href,
  type = "website",
  canonical,
  noindex = false,
  publishedTime,
  modifiedTime,
  jsonLd = [],
} = Astro.props;

const t = useTranslations(locale);
const canonicalUrl = canonical ?? new URL(Astro.url.pathname, SITE.url).href;
const rssHref = locale === defaultLocale ? "/rss.xml" : `/${locale}/rss.xml`;
---

<!doctype html>
<html lang={locale}>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="generator" content={Astro.generator} />
    <link rel="sitemap" href="/sitemap-index.xml" />
    <link rel="alternate" type="application/rss+xml" title={SITE.name} href={rssHref} />
    <Seo
      title={title}
      description={description}
      siteName={SITE.name}
      canonical={canonicalUrl}
      image={image}
      type={type}
      locale={locale}
      alternates={alternates}
      noindex={noindex}
      twitterHandle={SITE.twitterHandle}
      publishedTime={publishedTime}
      modifiedTime={modifiedTime}
    />
    <JsonLd
      data={webSite({ name: SITE.name, url: SITE.url, description: t("site.description") })}
    />
    {jsonLd.map((data) => <JsonLd data={data} />)}
  </head>
  <body class="flex min-h-dvh flex-col bg-background text-foreground antialiased">
    <Header locale={locale} switcherPath={switcherPath} availableLocales={availableLocales} />
    <main class="mx-auto w-full max-w-5xl flex-1 px-6">
      <slot />
    </main>
    <Footer locale={locale} />
  </body>
</html>
```

- [ ] **Step 3: Create `apps/web/src/components/LocaleSwitcher.astro`**

```astro
---
import { localePath, locales, type Locale } from "../i18n";

interface Props {
  locale: Locale;
  switcherPath: string;
  availableLocales: Locale[];
}

const { locale, switcherPath, availableLocales } = Astro.props;

// Link to the same page in the other locale when it exists, otherwise to its home.
const targets = locales.map((target) => ({
  locale: target,
  href: availableLocales.includes(target)
    ? localePath(target, switcherPath)
    : localePath(target),
  current: target === locale,
}));
---

<div
  class="flex items-center gap-1 rounded-md border border-border p-0.5 text-xs"
  aria-label="Language"
>
  {
    targets.map((target) =>
      target.current ? (
        <span class="rounded bg-muted px-2 py-1 font-semibold uppercase">{target.locale}</span>
      ) : (
        <a
          href={target.href}
          rel="alternate"
          hreflang={target.locale}
          class="rounded px-2 py-1 uppercase text-muted-foreground hover:text-foreground"
        >
          {target.locale}
        </a>
      ),
    )
  }
</div>
```

- [ ] **Step 4: Create `apps/web/src/components/Header.astro`**

```astro
---
import { localePath, useTranslations, type Locale } from "../i18n";
import { SITE } from "../site.config";
import LocaleSwitcher from "./LocaleSwitcher.astro";

interface Props {
  locale: Locale;
  switcherPath: string;
  availableLocales: Locale[];
}

const { locale, switcherPath, availableLocales } = Astro.props;
const t = useTranslations(locale);

const nav = [
  { href: localePath(locale, "blog"), label: t("nav.blog") },
  { href: localePath(locale, "glossary"), label: t("nav.glossary") },
  { href: localePath(locale, "about"), label: t("nav.about") },
];
---

<header class="border-b border-border">
  <div class="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-6">
    <a href={localePath(locale)} class="text-lg font-bold tracking-tight">{SITE.name}</a>
    <nav class="flex items-center gap-6 text-sm">
      {
        nav.map((item) => (
          <a
            href={item.href}
            class="text-muted-foreground transition-colors hover:text-foreground"
          >
            {item.label}
          </a>
        ))
      }
      <LocaleSwitcher
        locale={locale}
        switcherPath={switcherPath}
        availableLocales={availableLocales}
      />
    </nav>
  </div>
</header>
```

- [ ] **Step 5: Create `apps/web/src/components/Footer.astro`**

```astro
---
import { defaultLocale, useTranslations, type Locale } from "../i18n";
import { SITE } from "../site.config";

interface Props {
  locale: Locale;
}

const { locale } = Astro.props;
const t = useTranslations(locale);
const year = new Date().getFullYear();
const rssHref = locale === defaultLocale ? "/rss.xml" : `/${locale}/rss.xml`;
---

<footer class="mt-24 border-t border-border">
  <div
    class="mx-auto flex w-full max-w-5xl flex-col gap-2 px-6 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between"
  >
    <p>© {year} {SITE.name}. {t("footer.rights")}</p>
    <div class="flex gap-4">
      <a href="/llms.txt" class="hover:text-foreground">llms.txt</a>
      <a href="/sitemap-index.xml" class="hover:text-foreground">Sitemap</a>
      <a href={rssHref} class="hover:text-foreground">RSS</a>
    </div>
  </div>
</footer>
```

- [ ] **Step 6: Create `apps/web/src/components/PostCard.astro`**

```astro
---
import type { CollectionEntry } from "astro:content";
import { localePath, useTranslations, type Locale } from "../i18n";
import { parseId } from "../lib/content";
import { readingTime } from "../lib/reading-time";

interface Props {
  locale: Locale;
  post: CollectionEntry<"blog">;
}

const { locale, post } = Astro.props;
const t = useTranslations(locale);
const { slug } = parseId(post.id);
const minutes = readingTime(post.body ?? "");
const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "long" });
---

<article
  class="group relative flex flex-col gap-2 rounded-lg border border-border p-6 transition-colors hover:bg-muted/50"
>
  <div class="flex items-center gap-3 text-xs text-muted-foreground">
    <time datetime={post.data.pubDate.toISOString()}>
      {dateFormat.format(post.data.pubDate)}
    </time>
    <span>·</span>
    <span>{minutes} {t("blog.readingTime")}</span>
  </div>
  <h3 class="text-lg font-semibold tracking-tight">
    <a href={localePath(locale, `blog/${slug}`)} class="after:absolute after:inset-0">
      {post.data.title}
    </a>
  </h3>
  <p class="text-sm text-muted-foreground">{post.data.description}</p>
</article>
```

- [ ] **Step 7: Verify**

Run: `rm apps/web/src/components/.gitkeep && pnpm --filter web exec astro check && pnpm --filter web lint`
Expected: exit 0. This is also the first time `astro check` type-checks the `@workspace/seo` `.astro` components, since they are now imported.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat(web): base layout with SEO head wiring, header, footer, locale switcher"
```

---

### Task 12: Landing, About, 404

**Files:**
- Create: `apps/web/src/components/pages/HomePage.astro`, `apps/web/src/components/pages/AboutPage.astro`
- Create: `apps/web/src/pages/fr/index.astro`, `apps/web/src/pages/about.astro`, `apps/web/src/pages/fr/about.astro`, `apps/web/src/pages/404.astro`
- Modify: `apps/web/src/pages/index.astro` (replace placeholder)
- Delete: `apps/web/src/layouts/main.astro`

Check first: `grep -n "buttonVariants" packages/ui/src/components/button.tsx` — the standard shadcn button exports `buttonVariants`. Links styled as buttons use `buttonVariants()` (an `<a>` inside a `<button>` is invalid HTML). If the export is missing, add `export { buttonVariants }` to the existing file.

- [ ] **Step 1: Create `apps/web/src/components/pages/HomePage.astro`**

```astro
---
import { buttonVariants } from "@workspace/ui/components/button";
import BaseLayout from "../../layouts/BaseLayout.astro";
import { getAlternates, localePath, locales, useTranslations, type Locale } from "../../i18n";
import { getPosts } from "../../lib/content";
import { SITE } from "../../site.config";
import PostCard from "../PostCard.astro";

interface Props {
  locale: Locale;
}

const { locale } = Astro.props;
const t = useTranslations(locale);
const posts = (await getPosts(locale)).slice(0, 3);

const features = [
  { title: t("home.features.i18n.title"), description: t("home.features.i18n.description") },
  { title: t("home.features.og.title"), description: t("home.features.og.description") },
  { title: t("home.features.files.title"), description: t("home.features.files.description") },
];
---

<BaseLayout
  locale={locale}
  title={SITE.name}
  description={t("site.description")}
  switcherPath=""
  alternates={getAlternates("", locales, SITE.url)}
>
  <section class="flex flex-col items-center gap-6 py-24 text-center">
    <span
      class="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground"
    >
      {t("home.hero.badge")}
    </span>
    <h1 class="max-w-3xl text-balance text-5xl font-bold tracking-tight">
      {t("home.hero.title")}
    </h1>
    <p class="max-w-2xl text-pretty text-lg text-muted-foreground">
      {t("home.hero.subtitle")}
    </p>
    <div class="flex gap-3">
      <a href={localePath(locale, "blog")} class={buttonVariants()}>{t("home.hero.cta")}</a>
      <a href={localePath(locale, "glossary")} class={buttonVariants({ variant: "outline" })}>
        {t("home.hero.secondary")}
      </a>
    </div>
  </section>

  <section class="py-12">
    <h2 class="mb-8 text-2xl font-semibold tracking-tight">{t("home.features.title")}</h2>
    <div class="grid gap-4 sm:grid-cols-3">
      {
        features.map((feature) => (
          <div class="rounded-lg border border-border p-6">
            <h3 class="mb-2 font-semibold">{feature.title}</h3>
            <p class="text-sm text-muted-foreground">{feature.description}</p>
          </div>
        ))
      }
    </div>
  </section>

  <section class="py-12">
    <div class="mb-8 flex items-center justify-between">
      <h2 class="text-2xl font-semibold tracking-tight">{t("home.blog.title")}</h2>
      <a
        href={localePath(locale, "blog")}
        class="text-sm text-muted-foreground hover:text-foreground"
      >
        {t("home.blog.viewAll")} →
      </a>
    </div>
    <div class="grid gap-4 sm:grid-cols-3">
      {posts.map((post) => <PostCard locale={locale} post={post} />)}
    </div>
  </section>

  <section class="my-12 rounded-xl border border-border bg-muted/30 px-8 py-16 text-center">
    <h2 class="text-3xl font-semibold tracking-tight">{t("home.cta.title")}</h2>
    <p class="mx-auto mt-3 max-w-xl text-muted-foreground">{t("home.cta.subtitle")}</p>
    <div class="mt-6">
      <a href={localePath(locale, "about")} class={buttonVariants({ size: "lg" })}>
        {t("home.cta.button")}
      </a>
    </div>
  </section>
</BaseLayout>
```

- [ ] **Step 2: Create `apps/web/src/components/pages/AboutPage.astro`**

```astro
---
import BaseLayout from "../../layouts/BaseLayout.astro";
import { getAlternates, locales, useTranslations, type Locale } from "../../i18n";
import { SITE } from "../../site.config";

interface Props {
  locale: Locale;
}

const { locale } = Astro.props;
const t = useTranslations(locale);
---

<BaseLayout
  locale={locale}
  title={t("about.title")}
  description={t("about.description")}
  switcherPath="about"
  alternates={getAlternates("about", locales, SITE.url)}
>
  <article class="mx-auto max-w-2xl space-y-6 py-16">
    <h1 class="text-4xl font-bold tracking-tight">{t("about.title")}</h1>
    <p class="leading-7 text-muted-foreground">{t("about.p1")}</p>
    <p class="leading-7 text-muted-foreground">{t("about.p2")}</p>
    <p class="leading-7 text-muted-foreground">{t("about.p3")}</p>
  </article>
</BaseLayout>
```

- [ ] **Step 3: Replace `apps/web/src/pages/index.astro` and add the other route files**

`apps/web/src/pages/index.astro` (replace entire contents):

```astro
---
import HomePage from "../components/pages/HomePage.astro";
---

<HomePage locale="en" />
```

`apps/web/src/pages/fr/index.astro`:

```astro
---
import HomePage from "../../components/pages/HomePage.astro";
---

<HomePage locale="fr" />
```

`apps/web/src/pages/about.astro`:

```astro
---
import AboutPage from "../components/pages/AboutPage.astro";
---

<AboutPage locale="en" />
```

`apps/web/src/pages/fr/about.astro`:

```astro
---
import AboutPage from "../../components/pages/AboutPage.astro";
---

<AboutPage locale="fr" />
```

`apps/web/src/pages/404.astro`:

```astro
---
import { buttonVariants } from "@workspace/ui/components/button";
import BaseLayout from "../layouts/BaseLayout.astro";
import { useTranslations } from "../i18n";

const t = useTranslations("en");
---

<BaseLayout
  locale="en"
  title={t("notFound.title")}
  description={t("notFound.body")}
  switcherPath=""
  noindex
>
  <section class="flex flex-col items-center gap-4 py-32 text-center">
    <p class="text-sm font-semibold text-muted-foreground">404</p>
    <h1 class="text-4xl font-bold tracking-tight">{t("notFound.title")}</h1>
    <p class="text-muted-foreground">{t("notFound.body")}</p>
    <a href="/" class={`mt-4 ${buttonVariants({ variant: "outline" })}`}>
      {t("notFound.home")}
    </a>
  </section>
</BaseLayout>
```

- [ ] **Step 4: Delete the old layout**

```bash
rm apps/web/src/layouts/main.astro
```

- [ ] **Step 5: Verify with a full build**

Run: `pnpm --filter web exec astro check && pnpm --filter web build`
Expected: build succeeds; `apps/web/dist/index.html`, `dist/fr/index.html`, `dist/about/index.html`, `dist/404.html` exist. (Links to `/og/site.png` and `/rss.xml` point at endpoints created in Task 15 — dead links don't fail the build.)

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(web): landing, about and 404 pages in en/fr"
```

---

### Task 13: Blog — paginated index, post pages, tag pages, author pages

**Files:**
- Create: `apps/web/src/components/pages/BlogIndexPage.astro`, `BlogPostPage.astro`, `TagPage.astro`, `AuthorPage.astro`
- Create: `apps/web/src/pages/blog/[...page].astro`, `apps/web/src/pages/blog/[slug].astro`, `apps/web/src/pages/blog/tags/[tag].astro`, `apps/web/src/pages/authors/[slug].astro`
- Create: the four `apps/web/src/pages/fr/...` twins

**Route collision note:** `/blog/[...page]` and `/blog/[slug]` overlap (`/blog/2` vs `/blog/my-post`). Astro sorts static > named > rest, so `[slug]` wins for one segment — which is wrong for `/blog/2`. To avoid the ambiguity entirely, paginated pages live under `/blog/page/2`: the index route is `src/pages/blog/index.astro` (page 1) + `src/pages/blog/page/[page].astro` (page 2+). Slugs never collide with `page`.

- [ ] **Step 1: Create `apps/web/src/components/pages/BlogIndexPage.astro`**

```astro
---
import type { Page } from "astro";
import type { CollectionEntry } from "astro:content";
import BaseLayout from "../../layouts/BaseLayout.astro";
import { getAlternates, locales, useTranslations, type Locale } from "../../i18n";
import { SITE } from "../../site.config";
import PostCard from "../PostCard.astro";

interface Props {
  locale: Locale;
  page: Page<CollectionEntry<"blog">>;
}

const { locale, page } = Astro.props;
const t = useTranslations(locale);
const switcherPath = page.currentPage === 1 ? "blog" : `blog/page/${page.currentPage}`;
---

<BaseLayout
  locale={locale}
  title={t("blog.title")}
  description={t("blog.description")}
  switcherPath={switcherPath}
  alternates={getAlternates(switcherPath, locales, SITE.url)}
>
  <section class="py-16">
    <h1 class="text-4xl font-bold tracking-tight">{t("blog.title")}</h1>
    <p class="mt-3 max-w-2xl text-muted-foreground">{t("blog.description")}</p>
    <div class="mt-10 grid gap-4 sm:grid-cols-2">
      {page.data.map((post) => <PostCard locale={locale} post={post} />)}
    </div>
    <nav class="mt-10 flex justify-between text-sm">
      {
        page.url.prev ? (
          <a href={page.url.prev} class="hover:underline">
            ← {t("blog.newer")}
          </a>
        ) : (
          <span />
        )
      }
      {
        page.url.next ? (
          <a href={page.url.next} class="hover:underline">
            {t("blog.older")} →
          </a>
        ) : (
          <span />
        )
      }
    </nav>
  </section>
</BaseLayout>
```

- [ ] **Step 2: Create the blog index routes**

`apps/web/src/pages/blog/index.astro`:

```astro
---
import type { Page } from "astro";
import type { CollectionEntry } from "astro:content";
import BlogIndexPage from "../../components/pages/BlogIndexPage.astro";
import { getPosts } from "../../lib/content";

const POSTS_PER_PAGE = 9;
const posts = await getPosts("en");
const pageData = posts.slice(0, POSTS_PER_PAGE);

// Hand-built Page object for page 1 (page 2+ lives at /blog/page/[page]).
const page: Page<CollectionEntry<"blog">> = {
  data: pageData,
  start: 0,
  end: pageData.length - 1,
  size: POSTS_PER_PAGE,
  total: posts.length,
  currentPage: 1,
  lastPage: Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE)),
  url: {
    current: "/blog/",
    prev: undefined,
    next: posts.length > POSTS_PER_PAGE ? "/blog/page/2/" : undefined,
    first: undefined,
    last: undefined,
  },
};
---

<BlogIndexPage locale="en" page={page} />
```

`apps/web/src/pages/fr/blog/index.astro` — identical except `getPosts("fr")`, `locale="fr"`, and URLs prefixed `/fr` (`current: "/fr/blog/"`, `next: ... "/fr/blog/page/2/"`).

`apps/web/src/pages/blog/page/[page].astro`:

```astro
---
import type { GetStaticPaths, InferGetStaticPropsType } from "astro";
import BlogIndexPage from "../../../components/pages/BlogIndexPage.astro";
import { getPosts } from "../../../lib/content";

export const getStaticPaths = (async ({ paginate }) => {
  const paginated = paginate(await getPosts("en"), { pageSize: 9 });
  // Page 1 is served by /blog/index.astro.
  return paginated.filter((p) => p.params.page !== "1");
}) satisfies GetStaticPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;
const { page } = Astro.props;
---

<BlogIndexPage locale="en" page={page} />
```

`apps/web/src/pages/fr/blog/page/[page].astro` — identical except `getPosts("fr")` and `locale="fr"` (import depth gains one `../`).

- [ ] **Step 3: Create `apps/web/src/components/pages/BlogPostPage.astro`**

```astro
---
import { getEntry, render, type CollectionEntry } from "astro:content";
import { article, breadcrumbList } from "@workspace/seo/lib/json-ld";
import BaseLayout from "../../layouts/BaseLayout.astro";
import { getAlternates, localePath, useTranslations, type Locale } from "../../i18n";
import { parseId } from "../../lib/content";
import { readingTime } from "../../lib/reading-time";
import { SITE } from "../../site.config";

interface Props {
  locale: Locale;
  post: CollectionEntry<"blog">;
  availableLocales: Locale[];
}

const { locale, post, availableLocales } = Astro.props;
const t = useTranslations(locale);
const { locale: contentLocale, slug } = parseId(post.id);
// Fallback pages (fr URL serving en content) canonicalize to the original.
const isFallback = contentLocale !== locale;
const author = await getEntry(post.data.author);
const { Content } = await render(post);
const minutes = readingTime(post.body ?? "");
const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "long" });

const path = `blog/${slug}`;
const url = new URL(localePath(locale, path), SITE.url).href;
const canonical = isFallback
  ? new URL(localePath(contentLocale, path), SITE.url).href
  : undefined;
const image = new URL(`/og/blog/${post.id}.png`, SITE.url).href;

const jsonLd = [
  article({
    headline: post.data.title,
    description: post.data.description,
    url,
    datePublished: post.data.pubDate.toISOString(),
    dateModified: (post.data.updatedDate ?? post.data.pubDate).toISOString(),
    authorName: author?.data.name ?? SITE.name,
    authorUrl: author
      ? new URL(localePath(locale, `authors/${author.id}`), SITE.url).href
      : undefined,
    image,
  }),
  breadcrumbList([
    { name: t("nav.home"), url: new URL(localePath(locale), SITE.url).href },
    { name: t("blog.title"), url: new URL(localePath(locale, "blog"), SITE.url).href },
    { name: post.data.title, url },
  ]),
];
---

<BaseLayout
  locale={locale}
  title={post.data.title}
  description={post.data.description}
  switcherPath={path}
  availableLocales={availableLocales}
  alternates={getAlternates(path, availableLocales, SITE.url)}
  image={image}
  type="article"
  canonical={canonical}
  publishedTime={post.data.pubDate.toISOString()}
  modifiedTime={post.data.updatedDate?.toISOString()}
  jsonLd={jsonLd}
>
  <article class="mx-auto max-w-2xl py-16">
    <header class="mb-10">
      <div class="flex flex-wrap gap-2">
        {
          post.data.tags.map((tag) => (
            <a
              href={localePath(locale, `blog/tags/${tag}`)}
              class="rounded-full border border-border px-3 py-0.5 text-xs text-muted-foreground hover:text-foreground"
            >
              #{tag}
            </a>
          ))
        }
      </div>
      <h1 class="mt-4 text-balance text-4xl font-bold tracking-tight">{post.data.title}</h1>
      <div class="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        {
          author && (
            <span>
              {t("blog.by")}{" "}
              <a
                href={localePath(locale, `authors/${author.id}`)}
                class="font-medium text-foreground hover:underline"
              >
                {author.data.name}
              </a>
            </span>
          )
        }
        {author && <span>·</span>}
        <time datetime={post.data.pubDate.toISOString()}>
          {dateFormat.format(post.data.pubDate)}
        </time>
        <span>·</span>
        <span>{minutes} {t("blog.readingTime")}</span>
      </div>
      {
        post.data.updatedDate && (
          <p class="mt-2 text-xs text-muted-foreground">
            {t("blog.updated")}{" "}
            <time datetime={post.data.updatedDate.toISOString()}>
              {dateFormat.format(post.data.updatedDate)}
            </time>
          </p>
        )
      }
    </header>
    <div class="prose prose-neutral dark:prose-invert max-w-none">
      <Content />
    </div>
  </article>
</BaseLayout>
```

- [ ] **Step 4: Create the post routes**

`apps/web/src/pages/blog/[slug].astro`:

```astro
---
import type { GetStaticPaths, InferGetStaticPropsType } from "astro";
import BlogPostPage from "../../components/pages/BlogPostPage.astro";
import { getPostLocales, getPosts, parseId } from "../../lib/content";

export const getStaticPaths = (async () => {
  const posts = await getPosts("en");
  return Promise.all(
    posts.map(async (post) => {
      const slug = parseId(post.id).slug;
      return {
        params: { slug },
        props: { post, availableLocales: await getPostLocales(slug) },
      };
    }),
  );
}) satisfies GetStaticPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;
const { post, availableLocales } = Astro.props;
---

<BlogPostPage locale="en" post={post} availableLocales={availableLocales} />
```

`apps/web/src/pages/fr/blog/[slug].astro` — identical except `getPosts("fr")`, `locale="fr"`, and one extra `../` on imports.

- [ ] **Step 5: Create `apps/web/src/components/pages/TagPage.astro`**

```astro
---
import type { CollectionEntry } from "astro:content";
import BaseLayout from "../../layouts/BaseLayout.astro";
import { getAlternates, locales, useTranslations, type Locale } from "../../i18n";
import { SITE } from "../../site.config";
import PostCard from "../PostCard.astro";

interface Props {
  locale: Locale;
  tag: string;
  posts: CollectionEntry<"blog">[];
}

const { locale, tag, posts } = Astro.props;
const t = useTranslations(locale);
const path = `blog/tags/${tag}`;
---

<BaseLayout
  locale={locale}
  title={`${t("blog.taggedWith")} #${tag}`}
  description={t("blog.description")}
  switcherPath={path}
  alternates={getAlternates(path, locales, SITE.url)}
>
  <section class="py-16">
    <h1 class="text-4xl font-bold tracking-tight">
      {t("blog.taggedWith")} <span class="text-muted-foreground">#{tag}</span>
    </h1>
    <div class="mt-10 grid gap-4 sm:grid-cols-2">
      {posts.map((post) => <PostCard locale={locale} post={post} />)}
    </div>
  </section>
</BaseLayout>
```

- [ ] **Step 6: Create the tag routes**

`apps/web/src/pages/blog/tags/[tag].astro`:

```astro
---
import type { GetStaticPaths, InferGetStaticPropsType } from "astro";
import TagPage from "../../../components/pages/TagPage.astro";
import { getPosts, getTags } from "../../../lib/content";

export const getStaticPaths = (async () => {
  const tags = await getTags("en");
  const posts = await getPosts("en");
  return [...tags.keys()].map((tag) => ({
    params: { tag },
    props: { posts: posts.filter((post) => post.data.tags.includes(tag)) },
  }));
}) satisfies GetStaticPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;
const { posts } = Astro.props;
const { tag } = Astro.params;
---

<TagPage locale="en" tag={tag} posts={posts} />
```

`apps/web/src/pages/fr/blog/tags/[tag].astro` — identical except `getTags("fr")`/`getPosts("fr")`, `locale="fr"`, one extra `../`.

- [ ] **Step 7: Create `apps/web/src/components/pages/AuthorPage.astro`**

```astro
---
import type { CollectionEntry } from "astro:content";
import { person } from "@workspace/seo/lib/json-ld";
import BaseLayout from "../../layouts/BaseLayout.astro";
import { getAlternates, localePath, locales, useTranslations, type Locale } from "../../i18n";
import { SITE } from "../../site.config";
import PostCard from "../PostCard.astro";

interface Props {
  locale: Locale;
  author: CollectionEntry<"authors">;
  posts: CollectionEntry<"blog">[];
}

const { locale, author, posts } = Astro.props;
const t = useTranslations(locale);
const bio = author.data.bio[locale] ?? author.data.bio.en;
const path = `authors/${author.id}`;
const url = new URL(localePath(locale, path), SITE.url).href;
const socials = Object.entries(author.data.socials) as Array<[string, string]>;

const jsonLd = [
  person({
    name: author.data.name,
    url,
    description: bio,
    sameAs: socials.map(([, href]) => href),
  }),
];
---

<BaseLayout
  locale={locale}
  title={author.data.name}
  description={bio}
  switcherPath={path}
  alternates={getAlternates(path, locales, SITE.url)}
  jsonLd={jsonLd}
>
  <section class="py-16">
    <header class="max-w-2xl">
      <h1 class="text-4xl font-bold tracking-tight">{author.data.name}</h1>
      <p class="mt-1 text-sm font-medium text-muted-foreground">{author.data.role}</p>
      <p class="mt-4 leading-7 text-muted-foreground">{bio}</p>
      <div class="mt-4 flex gap-4 text-sm">
        {
          socials.map(([network, href]) => (
            <a href={href} rel="me noreferrer" target="_blank" class="capitalize hover:underline">
              {network}
            </a>
          ))
        }
      </div>
    </header>
    <h2 class="mt-16 text-2xl font-semibold tracking-tight">
      {t("authors.postsBy")} {author.data.name}
    </h2>
    <div class="mt-8 grid gap-4 sm:grid-cols-2">
      {posts.map((post) => <PostCard locale={locale} post={post} />)}
    </div>
  </section>
</BaseLayout>
```

- [ ] **Step 8: Create the author routes**

`apps/web/src/pages/authors/[slug].astro`:

```astro
---
import type { GetStaticPaths, InferGetStaticPropsType } from "astro";
import { getCollection } from "astro:content";
import AuthorPage from "../../components/pages/AuthorPage.astro";
import { getPosts } from "../../lib/content";

export const getStaticPaths = (async () => {
  const authors = await getCollection("authors");
  return authors.map((author) => ({ params: { slug: author.id }, props: { author } }));
}) satisfies GetStaticPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;
const { author } = Astro.props;
const posts = (await getPosts("en")).filter((post) => post.data.author.id === author.id);
---

<AuthorPage locale="en" author={author} posts={posts} />
```

`apps/web/src/pages/fr/authors/[slug].astro` — identical except `getPosts("fr")`, `locale="fr"`, one extra `../`.

- [ ] **Step 9: Verify with a full build**

Run: `pnpm --filter web exec astro check && pnpm --filter web build`
Expected: build succeeds. Check output:

```bash
ls apps/web/dist/blog apps/web/dist/fr/blog apps/web/dist/authors
```

Expected: post directories for all 3 slugs in both locale trees, `tags/` dirs, `authors/jane-doe` and `authors/alex-martin`.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat(web): blog index, posts, tags and author pages in en/fr"
```

---

### Task 14: Glossary (pSEO example section)

**Files:**
- Create: `apps/web/src/components/pages/GlossaryIndexPage.astro`, `GlossaryTermPage.astro`
- Create: `apps/web/src/pages/glossary/index.astro`, `apps/web/src/pages/glossary/[slug].astro`
- Create: `apps/web/src/pages/fr/glossary/index.astro`, `apps/web/src/pages/fr/glossary/[slug].astro`

- [ ] **Step 1: Create `apps/web/src/components/pages/GlossaryIndexPage.astro`**

```astro
---
import type { CollectionEntry } from "astro:content";
import BaseLayout from "../../layouts/BaseLayout.astro";
import { getAlternates, localePath, locales, useTranslations, type Locale } from "../../i18n";
import { SITE } from "../../site.config";

interface Props {
  locale: Locale;
  entries: CollectionEntry<"glossary">[];
}

const { locale, entries } = Astro.props;
const t = useTranslations(locale);
---

<BaseLayout
  locale={locale}
  title={t("glossary.title")}
  description={t("glossary.description")}
  switcherPath="glossary"
  alternates={getAlternates("glossary", locales, SITE.url)}
>
  <section class="py-16">
    <h1 class="text-4xl font-bold tracking-tight">{t("glossary.title")}</h1>
    <p class="mt-3 max-w-2xl text-muted-foreground">{t("glossary.description")}</p>
    <div class="mt-10 grid gap-4 sm:grid-cols-2">
      {
        entries.map((entry) => (
          <a
            href={localePath(locale, `glossary/${entry.data.slug}`)}
            class="rounded-lg border border-border p-6 transition-colors hover:bg-muted/50"
          >
            <h2 class="font-semibold tracking-tight">{entry.data.term}</h2>
            <p class="mt-2 text-sm text-muted-foreground">{entry.data.definition}</p>
          </a>
        ))
      }
    </div>
  </section>
</BaseLayout>
```

- [ ] **Step 2: Create `apps/web/src/components/pages/GlossaryTermPage.astro`**

```astro
---
import type { CollectionEntry } from "astro:content";
import { breadcrumbList } from "@workspace/seo/lib/json-ld";
import BaseLayout from "../../layouts/BaseLayout.astro";
import { getAlternates, localePath, useTranslations, type Locale } from "../../i18n";
import { getGlossaryEntries } from "../../lib/content";
import { SITE } from "../../site.config";

interface Props {
  locale: Locale;
  entry: CollectionEntry<"glossary">;
  availableLocales: Locale[];
}

const { locale, entry, availableLocales } = Astro.props;
const t = useTranslations(locale);
// Fallback pages (fr URL serving en content) canonicalize to the original.
const isFallback = entry.data.locale !== locale;
const path = `glossary/${entry.data.slug}`;
const url = new URL(localePath(locale, path), SITE.url).href;
const canonical = isFallback
  ? new URL(localePath(entry.data.locale, path), SITE.url).href
  : undefined;
const image = new URL(`/og/glossary/${entry.id}.png`, SITE.url).href;
const paragraphs = entry.data.body.split("\n\n");

const localeEntries = await getGlossaryEntries(locale);
const related = localeEntries.filter((candidate) =>
  entry.data.related.includes(candidate.data.slug),
);

const jsonLd = [
  breadcrumbList([
    { name: t("nav.home"), url: new URL(localePath(locale), SITE.url).href },
    { name: t("glossary.title"), url: new URL(localePath(locale, "glossary"), SITE.url).href },
    { name: entry.data.term, url },
  ]),
];
---

<BaseLayout
  locale={locale}
  title={entry.data.term}
  description={entry.data.definition}
  switcherPath={path}
  availableLocales={availableLocales}
  alternates={getAlternates(path, availableLocales, SITE.url)}
  image={image}
  type="article"
  canonical={canonical}
  jsonLd={jsonLd}
>
  <article class="mx-auto max-w-2xl py-16">
    <nav class="text-sm">
      <a href={localePath(locale, "glossary")} class="text-muted-foreground hover:text-foreground">
        ← {t("glossary.back")}
      </a>
    </nav>
    <h1 class="mt-6 text-4xl font-bold tracking-tight">{entry.data.term}</h1>
    <p class="mt-4 text-lg leading-7 text-muted-foreground">{entry.data.definition}</p>
    <div class="mt-8 space-y-6">
      {paragraphs.map((paragraph) => <p class="leading-7">{paragraph}</p>)}
    </div>
    {
      related.length > 0 && (
        <aside class="mt-12 rounded-lg border border-border p-6">
          <h2 class="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            {t("glossary.related")}
          </h2>
          <ul class="mt-3 flex flex-wrap gap-2">
            {related.map((relatedEntry) => (
              <li>
                <a
                  href={localePath(locale, `glossary/${relatedEntry.data.slug}`)}
                  class="rounded-full border border-border px-3 py-1 text-sm hover:bg-muted"
                >
                  {relatedEntry.data.term}
                </a>
              </li>
            ))}
          </ul>
        </aside>
      )
    }
  </article>
</BaseLayout>
```

- [ ] **Step 3: Create the glossary routes**

`apps/web/src/pages/glossary/index.astro`:

```astro
---
import GlossaryIndexPage from "../../components/pages/GlossaryIndexPage.astro";
import { getGlossaryEntries } from "../../lib/content";

const entries = await getGlossaryEntries("en");
---

<GlossaryIndexPage locale="en" entries={entries} />
```

`apps/web/src/pages/glossary/[slug].astro`:

```astro
---
import type { GetStaticPaths, InferGetStaticPropsType } from "astro";
import GlossaryTermPage from "../../components/pages/GlossaryTermPage.astro";
import { getGlossaryEntries, getGlossaryLocales } from "../../lib/content";

export const getStaticPaths = (async () => {
  const entries = await getGlossaryEntries("en");
  return Promise.all(
    entries.map(async (entry) => ({
      params: { slug: entry.data.slug },
      props: { entry, availableLocales: await getGlossaryLocales(entry.data.slug) },
    })),
  );
}) satisfies GetStaticPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;
const { entry, availableLocales } = Astro.props;
---

<GlossaryTermPage locale="en" entry={entry} availableLocales={availableLocales} />
```

`apps/web/src/pages/fr/glossary/index.astro` and `apps/web/src/pages/fr/glossary/[slug].astro` — identical except `getGlossaryEntries("fr")`, `locale="fr"`, one extra `../`.

- [ ] **Step 4: Verify with a full build**

Run: `pnpm --filter web build && ls apps/web/dist/glossary apps/web/dist/fr/glossary`
Expected: 6 term directories + index in `dist/glossary`, same set in `dist/fr/glossary` (untranslated terms present as fallback pages).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(web): glossary pSEO section from typed dataset in en/fr"
```

---

### Task 15: SEO endpoints — robots.txt, llms.txt, RSS, OG images

**Files:**
- Create: `apps/web/src/pages/robots.txt.ts`
- Create: `apps/web/src/pages/llms.txt.ts`
- Create: `apps/web/src/pages/rss.xml.ts`, `apps/web/src/pages/fr/rss.xml.ts`
- Create: `apps/web/src/pages/og/site.png.ts`
- Create: `apps/web/src/pages/og/blog/[...id].png.ts`
- Create: `apps/web/src/pages/og/glossary/[...id].png.ts`

- [ ] **Step 1: Create `apps/web/src/pages/robots.txt.ts`**

```ts
import type { APIRoute } from "astro";
import { buildRobotsTxt } from "@workspace/seo/lib/robots";
import { SITE } from "../site.config";

export const GET: APIRoute = () =>
  new Response(
    buildRobotsTxt({ sitemapUrl: new URL("/sitemap-index.xml", SITE.url).href }),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
```

- [ ] **Step 2: Create `apps/web/src/pages/llms.txt.ts`**

```ts
import type { APIRoute } from "astro";
import { buildLlmsTxt } from "@workspace/seo/lib/llmstxt";
import { en } from "../i18n/en";
import { localePath } from "../i18n";
import { getGlossaryEntries, getPosts, parseId } from "../lib/content";
import { SITE } from "../site.config";

export const GET: APIRoute = async () => {
  const posts = await getPosts("en");
  const terms = await getGlossaryEntries("en");

  const body = buildLlmsTxt({
    name: SITE.name,
    description: en["site.description"],
    sections: [
      {
        name: "Blog",
        links: posts.map((post) => ({
          title: post.data.title,
          url: new URL(localePath("en", `blog/${parseId(post.id).slug}`), SITE.url).href,
          description: post.data.description,
        })),
      },
      {
        name: "Glossary",
        links: terms.map((term) => ({
          title: term.data.term,
          url: new URL(localePath("en", `glossary/${term.data.slug}`), SITE.url).href,
          description: term.data.definition,
        })),
      },
      {
        name: "Pages",
        links: [
          {
            title: en["about.title"],
            url: new URL(localePath("en", "about"), SITE.url).href,
            description: en["about.description"],
          },
        ],
      },
    ],
  });

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
```

- [ ] **Step 3: Create the RSS endpoints**

`apps/web/src/pages/rss.xml.ts`:

```ts
import type { APIContext } from "astro";
import { buildFeed } from "@workspace/seo/lib/rss";
import { en } from "../i18n/en";
import { localePath } from "../i18n";
import { getPosts, parseId } from "../lib/content";
import { SITE } from "../site.config";

export async function GET(context: APIContext) {
  const posts = await getPosts("en");
  return buildFeed({
    title: SITE.name,
    description: en["site.description"],
    site: context.site ?? SITE.url,
    language: "en",
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: localePath("en", `blog/${parseId(post.id).slug}`),
    })),
  });
}
```

`apps/web/src/pages/fr/rss.xml.ts` — same but `getPosts("fr")`, `fr` dictionary import (`import { fr } from "../../i18n/fr"`), `language: "fr"`, `localePath("fr", ...)`, one extra `../`.

- [ ] **Step 4: Create the OG image endpoints**

`apps/web/src/pages/og/site.png.ts`:

```ts
import type { APIRoute } from "astro";
import { renderOgImage } from "@workspace/seo/og/render";
import { siteCard } from "@workspace/seo/og/template";
import { en } from "../../i18n/en";
import { SITE } from "../../site.config";

export const GET: APIRoute = () =>
  renderOgImage(
    siteCard({ siteName: SITE.name, tagline: en["site.tagline"], url: SITE.url }),
  );
```

`apps/web/src/pages/og/blog/[...id].png.ts`:

```ts
import { getCollection, getEntry } from "astro:content";
import { createOgImageEndpoint } from "@workspace/seo/og/endpoint";
import { articleCard, type ArticleCardProps } from "@workspace/seo/og/template";
import { SITE } from "../../../site.config";

export const { getStaticPaths, GET } = createOgImageEndpoint<ArticleCardProps>({
  paths: async () => {
    const posts = (await getCollection("blog")).filter((entry) => !entry.data.draft);
    return Promise.all(
      posts.map(async (post) => {
        const author = await getEntry(post.data.author);
        return {
          params: { id: post.id },
          props: {
            kicker: "Blog",
            title: post.data.title,
            meta: [author?.data.name, post.data.pubDate.toISOString().slice(0, 10)]
              .filter(Boolean)
              .join(" · "),
            siteName: SITE.name,
          },
        };
      }),
    );
  },
  template: articleCard,
});
```

`apps/web/src/pages/og/glossary/[...id].png.ts`:

```ts
import { getCollection } from "astro:content";
import { createOgImageEndpoint } from "@workspace/seo/og/endpoint";
import { articleCard, type ArticleCardProps } from "@workspace/seo/og/template";
import { SITE } from "../../../site.config";

export const { getStaticPaths, GET } = createOgImageEndpoint<ArticleCardProps>({
  paths: async () => {
    const entries = await getCollection("glossary");
    return entries.map((entry) => ({
      params: { id: entry.id },
      props: {
        kicker: "Glossary",
        title: entry.data.term,
        meta: entry.data.definition.slice(0, 90),
        siteName: SITE.name,
      },
    }));
  },
  template: articleCard,
});
```

- [ ] **Step 5: Verify with a full build and inspect the artifacts**

Run: `pnpm --filter web build`
Expected: build succeeds. Then:

```bash
ls apps/web/dist/robots.txt apps/web/dist/llms.txt apps/web/dist/rss.xml apps/web/dist/fr/rss.xml apps/web/dist/sitemap-index.xml apps/web/dist/og/site.png
ls apps/web/dist/og/blog/en apps/web/dist/og/blog/fr apps/web/dist/og/glossary/en
cat apps/web/dist/robots.txt
head -20 apps/web/dist/llms.txt
```

Expected: all files present; PNGs for every post and term; robots.txt shows the AI-crawler allow blocks and the sitemap line; llms.txt shows `# Speedrun`, the summary blockquote and the three sections.

- [ ] **Step 6: Visually spot-check one OG image**

Run: `open apps/web/dist/og/blog/en/what-is-programmatic-seo.png` (or view it with the Read tool).
Expected: dark card, purple "BLOG" kicker, legible bold title, author/date meta line, site name in the footer.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat(web): robots.txt, llms.txt, per-locale RSS and build-time OG images"
```

---

### Task 16: Final verification, formatting, README

**Files:**
- Modify: `README.md` (full rewrite)

- [ ] **Step 1: Run the full quality gate from the repo root**

```bash
pnpm format && pnpm lint && pnpm typecheck && pnpm build
```

Expected: all four succeed. `pnpm format` may reformat files — that's fine, it runs before the commit.

- [ ] **Step 2: Smoke-test the dev server**

```bash
pnpm --filter web dev &
sleep 5
curl -s http://localhost:4321/ | grep -o '<title>[^<]*</title>'
curl -s http://localhost:4321/fr/ | grep -o '<title>[^<]*</title>'
curl -s http://localhost:4321/robots.txt | head -3
curl -sI http://localhost:4321/og/site.png | grep -i content-type
kill %1
```

Expected: English and French titles, robots.txt content, `content-type: image/png`.

- [ ] **Step 3: Rewrite `README.md`**

```markdown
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
`src/pages/og/`. Sitemap, hreflang and llms.txt pick it up automatically.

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
```

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "docs: rewrite README for the programmatic SEO template"
```

---

## Self-review notes (already applied)

- **Spec coverage:** tooling→T1, packages/seo→T2–6, i18n→T7–8, content model→T9–10, layout/landing→T11–12, blog/authors→T13, glossary→T14, endpoints→T15, README→T16. Sitemap ships via config in T7 and is verified in T15.
- **Deviation from spec (documented in spec):** paginated blog pages live at `/blog/page/N` instead of `/blog/N` to avoid the `[slug]`/`[...page]` route collision.
- **Fallback + canonical rule:** fallback-rendered locale pages set `canonical` to the original and are excluded from hreflang alternates (`availableLocales`).
- **Known execution risks (check, don't assume):** exact `buttonVariants` export in `packages/ui`; `@fontsource/inter` `.woff` file paths; satori accepting plain object trees (cast in `render.ts`); `paginate()` param name with `[page]`. Each has a verification step in its task.


