# Onboarding content series — design

**Date:** 2026-07-08
**Status:** Approved
**Depends on:** 2026-07-08 contentbit blog pipeline (shipped, PR #1)

## Goal

Replace the three generic pSEO sample posts with an onboarding series that teaches the template while demonstrating it — each post uses the features it explains. Content-only change: no code, no new blocks, no route changes.

## Decisions (locked with user)

- **Replace, don't add:** the blog keeps exactly 3 en posts + 2 fr translations.
- **French:** posts 1 and 2 translated; post 3 en-only so its `/fr/blog/...` URL remains the live locale-fallback demo.
- **Inline execution** (single writer for a coherent voice), not subagent-per-task.

## The series

### Post 1 — "Make this template yours"
- Slug `make-this-template-yours`, en + fr, `pubDate: 2026-07-08` (newest → tops the index), author `jane-doe`, tags `["getting-started", "onboarding"]`.
- Content: clone/install → edit `src/site.config.ts` (URL, name, twitter handle — the one file to touch first) → locale setup in `src/i18n/` → what ships for free (robots.txt with AI-crawler allow groups, llms.txt, sitemap with hreflang, per-locale RSS, build-time OG images) → build & deploy anywhere static (no adapter).
- Blocks: `key-takeaways` after the intro; a `callout{type="tip"}` pointing at `site.config.ts`; closing `## FAQ` with a `faq` block (3 items en / 2+ fr): "Do I need a server?", "Can I remove French / add locales?", "Where do OG images come from?".

### Post 2 — "Write content with typed blocks"
- Slug `write-content-with-typed-blocks`, en + fr, `pubDate: 2026-07-07`, author `alex-martin`, tags `["content", "blocks"]`.
- Content: add a post (file location per locale, frontmatter fields, authors collection) → the four blocks, each explained *by an instance of itself* (a tip callout about callouts; a quote about quotes attributed to a fictional person who is not the post author; a key-takeaways box summarizing when to use which block) → validation story: `pnpm content:check`, bad props fail the build with line-precise diagnostics → translations and fallback behavior → per-post OG images generated from frontmatter. Fold in the old og-images post's satori fact (no woff2/variable fonts — static woff from `@fontsource/inter`) as a `callout{type="warning"}`.
- Blocks: all four (`callout`, `quote`, `key-takeaways`, `faq`). The faq (en + fr) asks content-authoring questions ("Can I use MDX?", "What happens if a block is invalid?", "How do drafts work?" — answers: no, plain md + blocks; build fails with diagnostics; `draft: true` or `_`-prefixed files).

### Post 3 — "Ship a programmatic SEO section"
- Slug `ship-a-pseo-section`, en only, `pubDate: 2026-07-06`, author `jane-doe`, tags `["programmatic-seo", "internal-linking"]`.
- Content: the glossary as a worked example — typed dataset in `src/data/glossary.ts` → inline loader in `src/content.config.ts` with the build-failing dangling-`related` guard → thin per-locale route files → related-terms internal linking (hub-and-spoke, orphans become data bugs caught at build) → sitemap, llms.txt, and OG images pick the section up automatically → closing checklist for shipping your own dataset. Fold in the old posts' keepers: thin-pages-fail-silently warning, hub-and-spoke triangle.
- Blocks: `key-takeaways`, `callout` (tip pointing at the loader guard in `content.config.ts`), `quote` (fictional attribution). No faq (fallback page doesn't need FAQPage JSON-LD; keeps criterion 4 meaningful).

## Coverage constraints (must all hold after the rewrite)

1. All four block types appear across the set; `key-takeaways` bodies have 2–6 bullets; all props valid (`content:check` green).
2. `faq` present in at least one translated post → `FAQPage` JSON-LD in built en **and** fr HTML (posts 1 and 2 both provide this).
3. Post 3 (en-only) contains at least one block → the fr fallback URL renders block markup with canonical pointing at the en original.
4. Quote attributions are fictional people distinct from the post's frontmatter author.
5. French copy: native register, no "pages profondes"-style calques; regular space before `?`/`:` matching existing prose.

## Mechanics

- Delete the 5 old files (`what-is-programmatic-seo` en/fr, `og-images-that-get-clicks` en/fr, `internal-linking-at-scale` en); create the 5 new ones. Old slugs die — sample content, no deployed SEO equity, no redirects needed.
- OG images, RSS, llms.txt, tag pages, and author pages all derive from frontmatter/collections and update automatically — verify, don't edit.
- README check: the "Writing content" section and any post-title references stay accurate (grep for old slugs/titles).
- One factual anchor per claim: every file path and command named in the posts must exist in the repo as written (posts are docs now — wrong paths are bugs).

## Out of scope

- Homepage/about/landing copy, glossary entries, code or block changes, new routes.

## Acceptance

1. `pnpm turbo lint typecheck content:check build --ui stream` green, 43 pages (post count unchanged, but unique tags grow 5 → 6 and tag pages exist per locale: 41 + 2).
2. Built HTML: FAQPage JSON-LD in en+fr for posts 1 and 2; blocks + en-canonical on `/fr/blog/ship-a-pseo-section/`; all four block types present somewhere in dist.
3. Blog index order: post 1 → 2 → 3 top-down in both locales.
4. Every file path/command mentioned in post bodies exists in the repo (spot-check by grep).
5. No references to deleted slugs anywhere (`grep -rn "what-is-programmatic-seo\|og-images-that-get-clicks\|internal-linking-at-scale" --include="*.md" --include="*.ts" --include="*.astro"` returns only git history/spec docs).
