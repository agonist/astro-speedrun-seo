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

:::quote{author="Maya Chen" role="Growth Engineer"}
The image does the clicking for you. If your card is a generic banner, you paid for the impression and gave away the click.
:::

## Keep templates typed

This template treats OG cards like any other component: typed props, versioned in git, previewed locally. The blog post you are reading has its own card at `/og/blog/en/og-images-that-get-clicks.png`, generated from its frontmatter.

## One rule of thumb

Design for the 300-pixel thumbnail, not the 1200-pixel canvas. If the title is not legible in a feed, the card failed.

:::callout{type="warning"}
Satori supports neither `woff2` nor variable fonts — ship static-weight `woff` files, like the Inter files this template loads from `@fontsource/inter`.
:::
