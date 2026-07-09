# Contentbit Feature Content Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Format note:** article tasks specify frontmatter, outline, required blocks, and acceptance checks instead of full prose — the article text is the deliverable and is validated by `contentbit validate` (exit 0), not by matching a transcript.

**Goal:** Make the template demonstrate every contentbit feature it ships but doesn't show: the agent workflow, the internal-link graph, studio + doctor, custom block definition, and the SEO brief contract — one article per feature, plus the config those articles document.

**Architecture:** Four new EN blog posts continue the existing onboarding series ("every post teaches a feature by using it"). Supporting changes land first (scripts, schema fields, SEO config, a new `stat` block) so each article documents something that actually exists in the repo. French versions are intentionally omitted — locale fallback is itself a demonstrated feature (see `ship-a-pseo-section.md`).

**Tech Stack:** Astro 7 content collections, contentbit 0.6.1 (`validate` / `links` / `doctor` / `brief` / `studio` / `agents`), Turbo (always run with `--ui stream` from agent shells), zod.

**Verified facts this plan relies on (from `node_modules/@contentbit/core/dist/*.d.ts`, v0.6.1):**
- Link frontmatter fields read by `contentbit links`: `slug`, `key`, `locale`, `type`, `intent`, `keywords: { primary?, secondary?[], lsi?[] }`, `linksTo: string[]`, `aliases: string[]`.
- `defineSeoConfig` is exported from `@contentbit/core`. Config shape: `{ pageTypes: Record<string, { requiredFrontmatter?, requiredSections?, requiredBlocks?, recommendedBlocks?, requiredLinksTo?, minOutgoingLinks?, minIncomingLinks? }>, pageDefaults: [{ type?, pathPrefix?, ... }], pages: Record<string, { type?, slug?, title?, description?, intent?, keywords?, linksTo? }> }`.
- `BlockDefinition.content` is required — a body-less block uses `markdownBody({ required: false })`.
- The CLI registry module must default-export an array of block definitions (`blocks/registry.ts` already documents this).
- `contentbit doctor` default config path: `contentbit.seo.config.ts` in cwd (`apps/web/`).
- Astro blog collection loads `**/[^_]*.md` under `src/content/blog`; route slug derives from file id, so frontmatter `slug` must equal the filename (sans `.md`) to stay truthful.

**Slugs and link plan for all posts (existing + new):**

| slug | locale(s) | linksTo |
|---|---|---|
| `make-this-template-yours` | en, fr | `write-content-with-typed-blocks`, `ship-a-pseo-section` |
| `write-content-with-typed-blocks` | en, fr | `define-your-own-block`, `ship-a-pseo-section` |
| `ship-a-pseo-section` | en | `grow-an-internal-link-graph` |
| `define-your-own-block` (new) | en | `write-content-with-typed-blocks` |
| `grow-an-internal-link-graph` (new) | en | `review-content-with-studio-and-doctor`, `ship-a-pseo-section` |
| `review-content-with-studio-and-doctor` (new) | en | `let-an-agent-write-your-content`, `grow-an-internal-link-graph` |
| `let-an-agent-write-your-content` (new) | en | `write-content-with-typed-blocks`, `review-content-with-studio-and-doctor` |

All new posts: `pubDate: 2026-07-09`, `author: alex-martin` (blocks/studio/agent posts) or `jane-doe` (link-graph post), `tags` per task.

---

### Task 1: Scripts, turbo tasks, gitignore, README rows

**Files:**
- Modify: `apps/web/package.json` (scripts)
- Modify: `package.json` (root scripts)
- Modify: `turbo.json`
- Modify: `.gitignore`
- Modify: `README.md` (scripts table)

- [ ] **Step 1: Add workspace scripts** to `apps/web/package.json` next to `content:check`:

```json
"content:links": "contentbit links \"src/content/blog/**/[^_]*.md\"",
"content:doctor": "contentbit doctor \"src/content/blog/**/[^_]*.md\" --registry ./blocks/registry.ts --no-generic-blocks"
```

- [ ] **Step 2: Add root passthroughs** in root `package.json`:

```json
"content:links": "turbo content:links --ui stream",
"content:doctor": "turbo content:doctor --ui stream"
```

(Existing root scripts don't pass `--ui stream`; these are new so bake it in — doctor/links output is meant to be read.)

- [ ] **Step 3: Add turbo tasks** in `turbo.json`:

```json
"content:links": { "cache": false },
"content:doctor": { "inputs": ["src/content/blog/**", "blocks/**", "contentbit.seo.config.ts"] }
```

- [ ] **Step 4: Gitignore the derived link index** — append to `.gitignore`:

```
.contentbit/
```

- [ ] **Step 5: README scripts table** — add rows for `pnpm content:links` (build/heal the internal-link index) and `pnpm content:doctor` (ranked content repair plan) next to the existing `content:check` / `content:studio` rows.

- [ ] **Step 6: Verify** — `cd apps/web && npm run content:doctor` exits 0 (findings allowed, no crash). Note: until Task 3 adds an SEO config, doctor runs without SEO findings.

- [ ] **Step 7: Commit** — `chore(web): add content:links and content:doctor scripts`

### Task 2: Blog schema gains link-graph fields

**Files:**
- Modify: `apps/web/src/content.config.ts:9-17`

- [ ] **Step 1: Extend the blog schema** — add to the `blog` collection's `z.object`:

```ts
// contentbit link-graph fields — read by `contentbit links` / `doctor`;
// slug mirrors the filename because Astro derives routes from the file id.
slug: z.string().optional(),
locale: z.enum(locales).optional(),
linksTo: z.array(z.string()).default([]),
aliases: z.array(z.string()).default([]),
keywords: z
  .object({
    primary: z.string().optional(),
    secondary: z.array(z.string()).default([]),
  })
  .optional(),
```

- [ ] **Step 2: Verify** — `cd apps/web && npx turbo typecheck --ui stream` passes.

- [ ] **Step 3: Commit** — `feat(web): blog schema accepts contentbit link-graph frontmatter`

### Task 3: Link frontmatter on the five existing posts + SEO config

**Files:**
- Modify: `apps/web/src/content/blog/en/*.md`, `apps/web/src/content/blog/fr/*.md` (frontmatter only)
- Create: `apps/web/contentbit.seo.config.ts`

- [ ] **Step 1: Add frontmatter** per the slug table above. Every post gets `slug`, `locale`, `linksTo`, `keywords.primary`, `keywords.secondary` (2-3 search-intent phrases each, matching the post's actual topic). FR posts carry the same slug as their EN sibling with `locale: fr`.

- [ ] **Step 2: Build the index** — `npm run content:links`. If duplicate-slug errors appear for EN/FR pairs, re-run with locale resolution (`contentbit links "src/content/blog/**/[^_]*.md" --locale-field locale --default-locale en`) and fold the working flags back into the `content:links` script. Inspect `.contentbit/link-index.json`: every page has `slug`, resolved `linksTo`, derived `linkedFrom`.

- [ ] **Step 3: Create `apps/web/contentbit.seo.config.ts`:**

```ts
import { defineSeoConfig } from "@contentbit/core"

/**
 * SEO contract for blog posts. `doctor` reports findings against it and
 * `contentbit brief <slug>` prints an agent-ready structure contract.
 */
export default defineSeoConfig({
  pageTypes: {
    article: {
      requiredFrontmatter: ["title", "description", "keywords"],
      recommendedBlocks: ["key-takeaways"],
      minOutgoingLinks: 1,
    },
  },
  pageDefaults: [{ pathPrefix: "src/content/blog", type: "article" }],
  pages: {
    "let-an-agent-write-your-content": {
      type: "article",
      intent: "Show how coding agents write validated contentbit content",
      keywords: {
        primary: "llm agent content workflow",
        secondary: ["claude code skills", "validated markdown"],
      },
      linksTo: ["write-content-with-typed-blocks"],
    },
  },
})
```

(Exact field names verified against `SeoConfigSchema` in `@contentbit/core/dist/seo.d.ts`. If `defineSeoConfig` turns out to also be re-exported from `contentbit`, prefer that import.)

- [ ] **Step 4: Verify** — `npm run content:check` exits 0; `npm run content:doctor` runs the SEO contract (expect `CB_SEO_*` findings only for the not-yet-written agent post); `npx contentbit brief let-an-agent-write-your-content "src/content/blog/**/[^_]*.md" --registry ./blocks/registry.ts --no-generic-blocks` prints a brief.

- [ ] **Step 5: Commit** — `feat(web): internal-link frontmatter and SEO contract config`

### Task 4: The `stat` block

**Files:**
- Modify: `apps/web/blocks/registry.ts`
- Create: `apps/web/blocks/Stat.astro`
- Modify: `apps/web/src/lib/contentbit.ts:12-28` (import + `blockComponents`)

- [ ] **Step 1: Define the block** in `registry.ts` (before `createBlockRegistry`), and `.add(stat)` to the registry chain:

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
    avoidWhen: ["Several related numbers — use a table", "The number is incidental"],
    example: ':::stat{value="5" label="typed blocks ship with this template"}\nCounted from `blocks/registry.ts` — the registry is the single source of truth.\n:::',
  },
})
```

- [ ] **Step 2: Create `Stat.astro`** following `Callout.astro`'s conventions (`not-prose`, `border-border`, `text-muted-foreground`, optional body rendered via `ctx.renderMarkdown` only when `node.data.markdown` is non-empty). Large `value`, small uppercase `label`, muted context line.

- [ ] **Step 3: Wire the component** — in `src/lib/contentbit.ts` import `Stat from "../../blocks/Stat.astro"` and add `stat: Stat` to `blockComponents` (strict mode throws otherwise).

- [ ] **Step 4: Verify** — `npx contentbit instructions --audience llm --registry ./blocks/registry.ts --no-generic-blocks` now documents `stat` (proves CLI picks up custom blocks with zero extra config — the article's core claim). `npx turbo typecheck --ui stream` passes.

- [ ] **Step 5: Commit** — `feat(web): stat block — worked example of a custom contentbit block`

### Task 5: Article — Define your own block

**Files:**
- Create: `apps/web/src/content/blog/en/define-your-own-block.md`

- [ ] **Step 1: Write the post.** Frontmatter: title "Define your own block", description mentioning schema → component → validation pickup, `pubDate: 2026-07-09`, `tags: ["content", "blocks", "customization"]`, `author: alex-martin`, slug/locale/linksTo/keywords per the plan table. Voice: match the existing series — second person, concrete file paths, "this post uses the feature it explains."

  Outline:
  1. Intro: the four shipped blocks are definitions in `blocks/registry.ts`, not framework built-ins; this post adds `stat` and uses it (`:::stat` demonstrating itself, e.g. value "3" label "files touched to ship a custom block").
  2. `## Define the schema` — the `defineBlock` call: name, zod props, content model choice (`markdownBody` vs `listItems` vs `childBlocks`), and the `authoring` guidance that feeds `contentbit instructions` so agents learn the block automatically.
  3. `## Render it` — `Stat.astro`, the `blockComponents` map in `src/lib/contentbit.ts`, and why strict mode makes a missing mapping a build failure instead of a silent hole.
  4. `## Validation picks it up for free` — run `content:check` with a typo'd `:::stats` and show the real `CB_UNKNOWN_BLOCK` diagnostic with the "Known blocks" hint; note the same registry feeds studio previews and the LLM authoring guide.
  5. Close with a `:::callout{type="tip"}` pointing at `key-takeaways`' `listItems` model as the next shape to copy.

- [ ] **Step 2: Validate** — `npx contentbit validate src/content/blog/en/define-your-own-block.md --registry ./blocks/registry.ts --no-generic-blocks` exits 0; then full-glob validate for cross-file links.

- [ ] **Step 3: Commit** — `feat(web): post — define your own block`

### Task 6: Article — Grow an internal link graph

**Files:**
- Create: `apps/web/src/content/blog/en/grow-an-internal-link-graph.md`

- [ ] **Step 1: Write the post.** Frontmatter per plan table, `author: jane-doe`, `tags: ["internal-linking", "seo"]`, description contrasting hardcoded markdown links with frontmatter-declared links. Must itself use `linksTo` (it's the demo).

  Outline:
  1. Intro: the glossary already fails builds on dangling `related` slugs (link to `ship-a-pseo-section`); this post brings the same guarantee to prose via contentbit.
  2. `## Declare links, don't hardcode them` — `slug` / `linksTo` / `aliases` / `keywords` frontmatter, shown from this very post's frontmatter.
  3. `## Build the index` — `pnpm content:links`, what `.contentbit/link-index.json` contains (`linkedFrom` is derived — never hand-written), why it's gitignored.
  4. `## What validation catches` — dangling slugs, duplicate slugs, orphans; `--fix` heals alias renames and nothing else.
  5. `## Keywords are for the next writer` — `keywords.primary/secondary` exist so a future author (or agent) picking `linksTo` targets can search intent, not filenames.
  6. `:::key-takeaways` near top; `:::faq` at the end with 2 real questions (e.g. "Does linksTo render anything?" — honest answer: it's a content contract; wiring a Related section onto it is an exercise, the data is already typed in `content.config.ts`).

- [ ] **Step 2: Validate** — full-glob `content:check` exits 0 AND `npm run content:links` reports no dangling links.

- [ ] **Step 3: Commit** — `feat(web): post — grow an internal link graph`

### Task 7: Article — Review content with studio and doctor

**Files:**
- Create: `apps/web/src/content/blog/en/review-content-with-studio-and-doctor.md`

- [ ] **Step 1: Write the post.** Frontmatter per plan table, `author: alex-martin`, `tags: ["content", "tooling"]`. Framing: studio to browse, doctor to fix.

  Outline:
  1. Intro: validation says "is it broken", studio/doctor say "is it good".
  2. `## Studio: the review surface` — `pnpm content:studio`, what the local app shows (previews, per-section word counts, block usage, link graph, keywords), read-only by design.
  3. `## Doctor: the ranked repair plan` — `pnpm content:doctor`, the priority order (validation → link errors → orphans → thin sections → block-less docs → SEO contract), `--json` for CI/agents, `--strict-warnings` / `--strict-seo` to gate builds.
  4. `## The SEO contract` — `contentbit.seo.config.ts` in this template: page types, required frontmatter, `minOutgoingLinks`; `contentbit brief <slug>` as the pre-writing contract.
  5. Use a `:::stat` (e.g. value "8" label "finding categories doctor ranks, worst first") and a `:::callout{type="note"}` that studio runs entirely locally — content never leaves the machine.

- [ ] **Step 2: Validate** — full-glob `content:check` exits 0.

- [ ] **Step 3: Commit** — `feat(web): post — review content with studio and doctor`

### Task 8: Article — Let an agent write your content

**Files:**
- Create: `apps/web/src/content/blog/en/let-an-agent-write-your-content.md`
- Commit (already generated, currently untracked): `apps/web/AGENTS.md`, `apps/web/.claude/skills/contentbit-author/SKILL.md`, `apps/web/.claude/skills/contentbit-audit/SKILL.md`

- [ ] **Step 1: Write the post.** Frontmatter per plan table, `author: alex-martin`, `tags: ["agents", "content", "workflow"]`. This is the distribution story — the template ships agent-ready and this post explains what that means.

  Outline:
  1. Intro: this template ships `AGENTS.md` and two Claude Code skills; an agent asked to "write a post about X" needs zero onboarding.
  2. `## What contentbit agents installed` — the marker-fenced `AGENTS.md` block (re-runnable, only rewrites its own block), `contentbit-author` and `contentbit-audit` skills; works with Claude Code, Cursor, Codex, Copilot.
  3. `## The loop an agent runs` — read `content:check` for conventions → `contentbit instructions --audience llm` for live block docs (including `stat`, added yesterday — nothing was regenerated) → write → `validate` until exit 0 → `links` for frontmatter targets. Include the actual diagnostic format line (`file:line:col severity CODE message` + `hint`).
  4. `## Why validation beats prompting` — schemas make hallucinated blocks a hard error, not a style-guide plea; exit codes are the feedback channel agents actually respect.
  5. `## Auditing, not just writing` — `contentbit-audit` + doctor `--json`.
  6. `:::key-takeaways` near top; `:::faq` closing (e.g. "Which agents work?", "Does the skill go stale?" — honest answer: skills read everything from the CLI at run time; re-run `contentbit agents` when contentbit itself adds features).

- [ ] **Step 2: Validate** — full-glob `content:check` exits 0; `npm run content:doctor` shows the SEO contract for this slug satisfied (it's the `pages` entry from Task 3).

- [ ] **Step 3: Commit** — includes the untracked agent files: `feat(web): post — let an agent write your content; ship agent guidance`

### Task 9: Cross-link existing posts + final verification

**Files:**
- Modify: `apps/web/src/content/blog/en/write-content-with-typed-blocks.md` (one sentence + linksTo, pointing at define-your-own-block)
- Modify: `apps/web/src/content/blog/en/ship-a-pseo-section.md` (one sentence + linksTo, pointing at grow-an-internal-link-graph)
- Modify: `README.md` (blog/onboarding mentions, if the series is listed)

- [ ] **Step 1: Add the forward links** — one natural sentence each in the existing posts' prose plus the `linksTo` entries from the plan table (frontmatter for these was set in Task 3; verify it matches).

- [ ] **Step 2: Full gate, in order:**

```sh
cd apps/web
npm run content:check        # exit 0
npm run content:links        # no dangling links, no orphan errors
npm run content:doctor       # no errors; suggestions acceptable
npx turbo build --ui stream  # site builds; FAQ JSON-LD and OG images pick up new posts
```

- [ ] **Step 3: Review `git status`** — nothing unexpected; `.contentbit/` ignored.

- [ ] **Step 4: Commit** — `feat(web): cross-link onboarding series to feature posts`

---

## Self-review notes

- Spec coverage: agent article (#1)→Task 8, link graph (#2)→Tasks 3+6, studio (#3)+doctor (#4)→Task 7, custom block (#5)→Tasks 4+5, seo config (#6)→Task 3, scripts (#7)→Task 1. All seven items from the approved list have tasks.
- Type consistency: `stat` block name/props identical in Tasks 4, 5, 7; slugs identical across the plan table, Task 3 frontmatter, and Task 3 SEO config `pages` key.
- Known uncertainty, handled in-plan: EN/FR duplicate-slug behavior of `contentbit links` (Task 3 Step 2 has the fallback flags); `defineSeoConfig` import source (Task 3 Step 3 note).
