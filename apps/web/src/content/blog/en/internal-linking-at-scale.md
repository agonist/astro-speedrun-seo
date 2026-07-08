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

:::callout{type="tip" title="See it in the code"}
The `related` array lives in `apps/web/src/data/glossary.ts`; the loader in `src/content.config.ts` validates it at build time, so a typo in a slug fails the build instead of silently dropping links.
:::

## Hubs and spokes

Index pages are hubs: they link to every entry in a section. Entry pages are spokes: they link back to the hub and sideways to related entries. That triangle is enough structure for a crawler to find everything in two hops.

## Avoid orphans mechanically

A page with no inbound links is invisible. When links derive from data, an orphan is a data bug you can catch at build time, not an audit finding six months later.
