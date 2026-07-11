# V1 reference hardening

Status: approved implementation follow-up to the original SEO template design.

## Context

The original July 7 template spec deliberately omitted a unit-test framework
while the SEO package was still being established. Contentbit 0.7 now treats
this repository as its production-shaped Astro reference, so compile-only proof
is no longer sufficient for crawler-facing output.

## Superseded decision

This spec supersedes the “No unit-test framework” decision in
`2026-07-07-seo-template-design.md`.

The reference template uses Vitest with Astro's Vite configuration for behavior
that requires rendering `.astro` components. Node's built-in test runner remains
the smaller choice for pure JavaScript policy tests.

## Required gate

`pnpm check` is the single release-readiness interface and CI command. It covers:

- lint and formatting, including active root documentation and configuration;
  historical plans and superseded specs remain archival and are not rewritten
- TypeScript and Astro diagnostics
- rendered SEO metadata and crawler-output behavior tests
- strict Contentbit validation
- an explicit, tested policy for facts supplied by the Astro host rather than
  Markdown
- the complete static production build

The gate must preserve the multilingual fallback model and build the full
reference site, including generated feeds, sitemap, llms.txt, robots.txt, and
Open Graph images.
