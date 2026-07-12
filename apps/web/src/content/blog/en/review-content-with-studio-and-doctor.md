---
title: "Review content with studio and doctor"
description: "Validation says broken or not. Studio and doctor answer the harder question — is it any good? — with a local dashboard, a ranked repair plan, and an SEO contract."
pubDate: 2026-07-09
tags: ["content", "tooling"]
author: alex-martin
slug: review-content-with-studio-and-doctor
key: review-content-with-studio-and-doctor
locale: en
linksTo:
  - grow-an-internal-link-graph
  - let-an-agent-write-your-content
keywords:
  primary: content health audit markdown
  secondary: [content quality dashboard, seo contract for posts]
---

`pnpm content:check` answers one question: is anything broken? Two more commands answer the harder one — is it any good? Studio is the room where you look at your content; doctor is the list of what to fix first.

:::key-takeaways{title="Key takeaways"}
- Studio is a local, read-only dashboard: previews, word counts, blocks, links
- Doctor prints findings ranked worst-first and never edits your files
- The SEO contract makes "done" checkable — and can plan pages before they exist
:::

## Studio: the review surface

```sh
pnpm content:studio
```

This starts a local, read-only web app over the same content glob and registry the validator uses. For every post: a rendered preview, per-section word counts, block usage, its edges in the [link graph](/blog/grow-an-internal-link-graph/), and its keywords. Nothing is uploaded anywhere and nothing writes to disk — it's a reviewing surface, not a CMS.

:::callout{type="note" title="Local means local"}
Studio runs entirely on your machine, off your working tree. Drafts, unpublished posts, half-written paragraphs — none of it leaves the room.
:::

## Doctor: the ranked repair plan

```sh
pnpm content:doctor
```

Doctor reads the content once and runs everything — block validation, link validation, document stats, the SEO contract — then prints findings worst-first:

:::stat{value="8" label="finding categories, ranked worst-first"}
Validation errors, link errors, orphans, thin sections, block-less documents, frontmatter drift, structural imbalance, SEO contract misses. Broken always outranks improvable.
:::

The ranking is the point. A dangling link ships a 404; a thin section ships a weak page; a missing `key-takeaways` block is a suggestion. Doctor never edits files — it hands you the plan and stops. For CI and [agents](/blog/let-an-agent-write-your-content/), `--json` prints the same findings as stable, structured data, and `--strict-warnings` / `--strict-seo` turn categories of findings into failing exit codes when you're ready to enforce them.

## The SEO contract

Doctor's last category comes from `apps/web/contentbit.seo.config.ts`, referenced by the shared `apps/web/contentbit.config.ts`. The SEO config declares what a finished post looks like — not as prose guidelines, but as checkable rules:

```ts
pageTypes: {
  article: {
    requiredFrontmatter: ["title", "description", "keywords"],
    recommendedBlocks: ["key-takeaways"],
    minOutgoingLinks: 1,
  },
},
```

The config can also plan pages that don't exist yet. Add an entry under `pages` with an intent and keywords, and `contentbit brief <slug>` prints the structure contract — required frontmatter, recommended blocks, required links, related pages from the link index, and acceptance checks — before a word is written. Doctor then tracks the planned page until its file exists and passes.

That closes the loop this series has been building: blocks make structure typed, the link graph makes references checkable, and the contract makes "done" a measurable claim instead of a feeling.
