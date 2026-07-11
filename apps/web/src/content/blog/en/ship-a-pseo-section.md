---
title: "Ship a programmatic SEO section"
description: "A worked example: how the glossary goes from a typed dataset to routes, internal links, sitemap entries, and OG images — part three of the onboarding series."
pubDate: 2026-07-06
tags: ["programmatic-seo", "internal-linking"]
author: jane-doe
slug: ship-a-pseo-section
key: ship-a-pseo-section
locale: en
linksTo: [make-this-template-yours, grow-an-internal-link-graph]
keywords:
  primary: programmatic seo astro
  secondary: [generate pages from data, pseo quality gates]
---

The [glossary](/glossary/) is this template's programmatic SEO section: pages generated from a dataset instead of written one at a time. This post walks the whole path so you can replace it with your own data. (Reading this at a `/fr/blog/` URL? You're seeing locale fallback live — this post has no French translation, so the French route serves the English original with a canonical pointing home.)

:::key-takeaways{title="Key takeaways"}
- A pSEO section is a dataset, a loader, thin routes, and links — in that order
- Quality gates live in the loader: bad data fails the build, not the audit
- Internal links are properties of the data, not editorial afterthoughts
- Sitemap, llms.txt, and OG images pick up new sections automatically
:::

## Start from data worth publishing

Programmatic pages work when the dataset is genuinely useful and every generated page answers a query someone actually types. Thin pages don't get penalized — they get ignored: they never rank, and they burn crawl budget while not ranking.

:::quote{author="Tomás Rivera" role="SEO consultant"}
Volume is a multiplier, not a strategy. Ten pages worth citing beat ten thousand that exist to exist.
:::

## The dataset

The glossary source is a typed TypeScript array in `src/data/glossary.ts`: each term has a slug, a `related` list, and per-locale content (`en` required, `fr` optional). The types are the editorial guidelines — you can't save a term without the fields a good page needs.

## The loader

`src/content.config.ts` turns that array into a content collection with an inline loader, one entry per (locale, term) pair that actually has content.

:::callout{type="tip" title="Fail the build, not the reader"}
The loader validates every `related` slug against the dataset and throws on a dangling reference. A typo becomes a red build instead of a silently dropped link on every page that used it.
:::

## The routes

Route files under `src/pages/glossary/` (and `src/pages/fr/`) are deliberately thin: they enumerate entries in `getStaticPaths` and delegate rendering to shared page components in `src/components/pages/`. Adding a section means adding data and two thin route files — not new page logic.

## Internal linking from data

Every term page links back to the glossary index and sideways to its `related` terms; the index links to everything. Hub and spokes — a crawler reaches any page in two hops, and because links derive from the `related` arrays, an orphan page is a data bug the build catches, not an audit finding six months later. Blog posts get the same guarantee through frontmatter — that's [the link graph post](/blog/grow-an-internal-link-graph/).

## The plumbing you don't write

A new section shows up in the sitemap and hreflang alternates automatically, gets its own heading and link list in `llms.txt` (one edit in `src/pages/llms.txt.ts` declares the section), and every entry gets a build-time OG card at `/og/glossary/<locale>/<slug>.png`.

## Your turn

Swap the glossary for your dataset:

1. Model it as a typed array in `src/data/` — encode relationships (`related`, categories) in the data
2. Add a collection with an inline loader in `src/content.config.ts`, guards included
3. Copy the glossary's thin route files and point them at your collection
4. Add the section to `src/pages/llms.txt.ts`
5. Run `pnpm build` and read `dist/` — sitemap, hreflang, OG images should all be there
