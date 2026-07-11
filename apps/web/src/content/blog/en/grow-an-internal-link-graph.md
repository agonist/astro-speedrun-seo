---
title: "Grow an internal link graph"
description: "Declare links in frontmatter instead of hardcoding URLs: slugs, linksTo, keywords, and the derived index that catches dangling and orphaned pages before they ship."
pubDate: 2026-07-09
tags: ["internal-linking", "seo"]
author: jane-doe
slug: grow-an-internal-link-graph
key: grow-an-internal-link-graph
locale: en
linksTo:
  - ship-a-pseo-section
  - review-content-with-studio-and-doctor
keywords:
  primary: internal link graph markdown
  secondary: [validated internal links, frontmatter links seo]
---

The [glossary](/blog/ship-a-pseo-section/) already treats internal links as data: a dangling `related` slug fails the build. Prose deserves the same guarantee. This post's own frontmatter declares its links, and the validator checks them against every other post — here's how the graph works.

:::key-takeaways{title="Key takeaways"}
- Declare links as `linksTo` slugs in frontmatter, not hardcoded URLs in prose
- `pnpm content:links` derives the full graph — `linkedFrom` is computed, never written
- Dangling targets, duplicate slugs, and orphaned pages are diagnostics, not surprises
- `keywords` exist so the next writer (or agent) can pick link targets by intent
:::

## Declare links, don't hardcode them

Every post carries its identity and its outgoing edges in frontmatter. This post's own header:

```yaml
slug: grow-an-internal-link-graph
locale: en
linksTo:
  - ship-a-pseo-section
  - review-content-with-studio-and-doctor
keywords:
  primary: internal link graph markdown
  secondary: [validated internal links, frontmatter links seo]
```

A markdown link in prose is a string that happens to look like a URL — rename the target file and it 404s silently. A `linksTo` entry is a claim the validator checks: the slug must exist, in the right locale, with no duplicates. In this template link identity is `(locale, slug)` — configured once as `same-locale-slug` in `contentbit.config.ts` — so `en` and `fr` versions of a post share a slug without colliding.

## Build the index

```sh
pnpm content:links
```

This writes `apps/web/.contentbit/link-index.json`: every page's slug, locale, keywords, resolved `linksTo`, and — derived, never hand-written — its `linkedFrom` backlinks. The file is gitignored because it's a build artifact; regenerate it any time. Writers author edges in one direction only, and the index answers the reverse question ("what links here?") for free.

## What validation catches

Three failure modes turn from silent decay into diagnostics:

- **Dangling links** — `linksTo: [ship-a-pseo-sectoin]` is an error naming the file and the unknown slug.
- **Duplicate slugs** — two files claiming the same `(locale, slug)` identity is an error on both.
- **Orphans** — a page nothing links to gets a warning. Every post in this series earns its inbound links; the warning is how you notice the one that didn't.

Locale fallback is a navigation concern rather than a graph edge. The French posts visibly link to the pSEO post's `/fr/blog/ship-a-pseo-section/` fallback URL, but they do not add the English page to `linksTo`: the validated graph remains locale-scoped while Astro serves the English original with its canonical pointing home. `scripts/doctor-policy.mjs` records that fallback model explicitly, so an unrelated cross-locale edge still fails CI.

There's also a repair mode: `pnpm content:links --fix` rewrites `linksTo` entries that point at a page's declared `aliases` (old slugs after a rename). It never invents links and never removes anything — healing, not authoring.

## Keywords are for the next writer

`keywords.primary` and `keywords.secondary` don't render anywhere. They exist so that whoever writes the *next* post — a person searching the index, or an agent reading `.contentbit/link-index.json` — can choose `linksTo` targets by search intent instead of guessing from filenames. The link graph grows one honest edge at a time, and the keywords are how each page advertises what it's an answer to.

:::callout{type="note" title="Does linksTo render anything?"}
Not yet — it's a content contract, checked at validation time. The data is typed in `src/content.config.ts`, so wiring a "Related posts" section onto `linksTo` is a straightforward exercise: the honest edges are already there.
:::
