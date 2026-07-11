---
title: "Make this template yours"
description: "The three files to touch first, what the template ships for free, and how to deploy it — the first post in the onboarding series."
pubDate: 2026-07-08
tags: ["getting-started", "onboarding"]
author: jane-doe
slug: make-this-template-yours
key: make-this-template-yours
locale: en
linksTo: [write-content-with-typed-blocks, ship-a-pseo-section]
keywords:
  primary: astro seo starter template
  secondary: [deploy an astro blog, site config in one file]
---

This blog is the template's documentation: every post teaches a feature by using it. This one gets you from clone to deployed. The next covers [writing content with typed blocks](/blog/write-content-with-typed-blocks/), and the last one walks through [shipping a programmatic SEO section](/blog/ship-a-pseo-section/).

:::key-takeaways{title="Key takeaways"}
- Edit `src/site.config.ts` first — every canonical URL, feed, and OG image derives from it
- Locales live in `src/i18n/`; English is the default, French ships as the worked example
- robots.txt, llms.txt, sitemap, RSS, and OG images are generated — you never edit them
- The output is plain static files: deploy anywhere, no server, no adapter
:::

## Point it at your site

Everything site-wide lives in one object in `apps/web/src/site.config.ts`: the production URL, the site name, and the Twitter handle. Change those three values and the canonical URLs, hreflang alternates, RSS feeds, JSON-LD, and OG-image footers all follow.

:::callout{type="tip" title="Start here"}
`src/site.config.ts` is deliberately the only file where your identity is spelled out. If you find yourself typing your domain anywhere else, something is wrong.
:::

## Choose your locales

Routing is prefix-except-default: English pages live at `/about/`, French at `/fr/about/`. The locale list sits in `src/i18n/locales.ts`, and the UI strings are typed dictionaries in `src/i18n/en.ts` and `src/i18n/fr.ts` — the French dictionary's type is derived from the English one, so a missing key is a build error, not a silent English leak.

## What you get for free

Every build regenerates the SEO surface from your content:

- `robots.txt` — allows the major AI crawlers (GPTBot, ClaudeBot, PerplexityBot, and friends) through explicit per-bot groups, so your disallow rules for `*` never lock them out by accident
- `llms.txt` — a machine-readable site summary following llmstxt.org, listing every section and post
- `sitemap-index.xml` — with hreflang entries for both locales
- RSS — per locale, at `/rss.xml` and `/fr/rss.xml`
- OG images — one PNG per page, rendered at build time; more on that in the FAQ

## Build and deploy

```sh
pnpm install
pnpm build
```

The result is a `dist/` folder of static files. Netlify, Vercel, Cloudflare Pages, an S3 bucket, a VPS running nginx — anything that serves files works. There is no adapter and no runtime.

## FAQ

:::faq
::faq-item{question="Do I need a server?"}
No. The template is fully static: every page, feed, and image is generated at build time. Rebuild when content changes — that's the whole operational model.
::faq-item{question="Can I remove French, or add another locale?"}
Yes. The locale list lives in `src/i18n/locales.ts`. To remove French, delete `fr` from it, drop `src/i18n/fr.ts`, and delete the `src/pages/fr/` directory. To add a locale, do the reverse: the typed dictionary will tell you exactly which strings you owe it.
::faq-item{question="Where do the OG images come from?"}
They're rendered at build time by satori (in `packages/seo`), one card per page, from the page's own frontmatter. No headless browser, no external service — check your network tab: `/og/site.png` is a plain static file.
:::
