---
title: "Write content with typed blocks"
description: "How to add posts, use the four contentbit blocks, survive validation, and get translations and OG images for free — part two of the onboarding series."
pubDate: 2026-07-07
tags: ["content", "blocks"]
author: alex-martin
slug: write-content-with-typed-blocks
key: write-content-with-typed-blocks
locale: en
linksTo: [ship-a-pseo-section, define-your-own-block]
keywords:
  primary: typed markdown blocks
  secondary: [contentbit blocks, validated markdown content]
---

Posts are plain Markdown files — no MDX, no imports, readable in any editor. Rich elements are [contentbit](https://contentbit.dev/) directive blocks: typed, validated at build time, and rendered by the Astro components in `apps/web/blocks/`. This post uses every block it explains.

## Add a post

Drop a file in `src/content/blog/en/` (or `fr/` for French). The frontmatter is validated by the schema in `src/content.config.ts`:

```markdown
---
title: "My post"
description: "One or two sentences — this feeds meta tags, RSS, and llms.txt."
pubDate: 2026-07-08
tags: ["content"]
author: jane-doe
---
```

`author` references the authors collection — one YAML file per person in `src/content/authors/`, which powers the byline, the author page, and the Article JSON-LD.

## The four blocks

**Callouts** hold a tip, note, or warning that supports the prose without interrupting it:

:::callout{type="tip" title="This box is a callout"}
Written as `:::callout{type="tip" title="..."}` with a Markdown body. Types: `tip`, `note`, `warning` — each gets its own accent color.
:::

**Quotes** carry a verbatim line from a real (or in a template, plausibly fictional) person:

:::quote{author="Priya Nair" role="Content Lead"}
A quote block should sound like a person said it. If you can swap the attribution without anyone noticing, it's prose wearing a costume.
:::

**Key takeaways** summarize — and here one summarizes the blocks themselves:

:::key-takeaways{title="Which block, when"}
- Callout: an aside the reader can skip without losing the thread
- Quote: a voice that isn't yours, attributed
- Key takeaways: 2–6 bullets a skimmer leaves with
- FAQ: real questions, and free FAQPage structured data
:::

**FAQ** closes this post below — and it does double duty, which is the next section's point.

## Blocks are typed, and the build enforces it

Every block is defined once in `apps/web/blocks/registry.ts` — a zod schema for its props and a content model for its body. Two consumers read that registry: the renderer, and the validation CLI.

```sh
pnpm content:check
```

Typo `type="danger"` into a callout and `content:check` fails with the file, line, and expected values — and so does `pnpm build`, because pages validate strictly while rendering. Invalid blocks fail the build, not the reader.

The four blocks above are a starting set, not a ceiling — the registry has since grown a `stat` block, and [defining your own](/blog/define-your-own-block/) is a three-file change.

## Translations and fallback

A translation is the same filename under `fr/`. If it exists, the French URL serves it and hreflang links the pair. If it doesn't, the French URL serves the English content with a canonical pointing back at the original — no 404, no duplicate-content penalty. The [third post in this series](/blog/ship-a-pseo-section/) is deliberately untranslated so you can see fallback live: visit its `/fr/blog/` URL.

## OG images, included

Every post gets a social card at `/og/blog/<locale>/<slug>.png`, rendered at build time from its title and tags. The template treats cards like components: typed props, versioned in git.

:::callout{type="warning" title="Fonts for satori"}
Satori supports neither `woff2` nor variable fonts — ship static-weight `woff` files, like the Inter files this template loads from `@fontsource/inter`.
:::

## FAQ

:::faq
::faq-item{question="Can I use MDX?"}
No — and that's a feature. Posts are plain Markdown plus typed blocks, so they stay readable as text, validate at build time, and never smuggle arbitrary components into content.
::faq-item{question="What happens if a block is invalid?"}
The build fails with a line-precise diagnostic naming the file, the prop, and the allowed values. The same check runs standalone as `pnpm content:check`, so CI catches it before a deploy ever starts.
::faq-item{question="How do drafts work?"}
Set `draft: true` in the frontmatter, or prefix the filename with `_`. Both keep the post out of the built site, the feeds, and validation.
:::
