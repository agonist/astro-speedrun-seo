---
title: "Define your own block"
description: "Schema, component, done — how this template grew a stat block in three files, and why validation, studio, and LLM authoring docs picked it up without any extra wiring."
pubDate: 2026-07-09
tags: ["content", "blocks", "customization"]
author: alex-martin
slug: define-your-own-block
key: define-your-own-block
locale: en
linksTo: [write-content-with-typed-blocks]
keywords:
  primary: custom contentbit block
  secondary: [define a markdown block, astro block component]
---

The blocks in [the typed-blocks post](/blog/write-content-with-typed-blocks/) aren't framework built-ins — every one is a definition in `apps/web/blocks/registry.ts`, and the registry is the single source of truth for rendering, validation, previews, and the LLM authoring guide. This post adds a block to prove it. Meet `stat`:

:::stat{value="3" label="files touched to ship a custom block"}
The registry definition, the Astro component, and one line in the component map. Everything else in this post picked the block up automatically.
:::

That box didn't exist when the previous posts were written. Here's the whole path.

:::key-takeaways{title="Key takeaways"}
- A block is a schema plus a component plus one line in the component map
- The `authoring` guidance teaches agents the block — it's docs that can't drift
- Validation, studio, and the LLM guide all read the registry: register once, covered everywhere
:::

## Define the schema

A block is a `defineBlock` call: a name, a zod schema for its props, and a content model for its body.

```ts
export const stat = defineBlock({
  name: "stat",
  description: "One highlighted metric with a label and optional context.",
  props: z.object({
    value: z.string(),
    label: z.string(),
  }),
  content: markdownBody({ required: false }),
  authoring: {
    useWhen: ["Calling out a single number the surrounding prose argues from"],
    avoidWhen: ["Several related numbers — use a table"],
    example: ':::stat{value="5" label="typed blocks ship with this template"}',
  },
})
```

Two choices matter more than they look:

- **The content model.** `markdownBody` takes prose, `listItems` takes bullets (that's `key-takeaways`), `childBlocks` nests other blocks (that's how `faq` contains `faq-item`). Pick the narrowest shape that fits — the validator enforces it, so a wrong shape is a build error, not a rendering surprise.
- **The `authoring` guidance.** `useWhen` / `avoidWhen` / `example` aren't comments. They feed `contentbit instructions --audience llm`, the live guide agents fetch before writing — which means an agent learns your new block the moment it's registered, from the same definition the validator runs.

Then register it: `.add(stat)` on the registry chain at the bottom of the file.

## Render it

`apps/web/blocks/Stat.astro` receives the validated props plus the parsed node — by the time a component runs, the schema has already passed, so it renders without defensive checks:

```astro
---
const { node, ctx, value, label } = Astro.props
const context = node.data.markdown.trim()
const html = context ? await ctx.renderMarkdown(context) : undefined
---
```

The last step is one line in `blockComponents` in `apps/web/src/lib/contentbit.ts`. That map is strict on purpose: a registered block with no component throws at build time. The failure mode for a half-wired block is a red build, not a silently empty `<div>`.

## Validation picks it up for free

Nothing else was configured. `pnpm content:check` reads the registry, so the moment `stat` was registered, this post validated — and a typo'd block name still fails with a diagnostic that names every block that does exist:

```
en/define-your-own-block.md:18:1 error CB_UNKNOWN_BLOCK
  Unknown block "stats".
  hint Known blocks: callout, quote, key-takeaways, stat, faq, faq-item.
```

The same registry feeds `pnpm content:studio` previews and the LLM authoring guide, so "add a block" is a schema decision, not a tooling project.

:::callout{type="tip" title="Next shape to copy"}
`stat` uses the simplest content model. When your block needs structured bullets instead of prose, copy `key-takeaways` — its `listItems({ minItems: 2, maxItems: 6 })` model shows the validator enforcing list length, not just presence.
:::
