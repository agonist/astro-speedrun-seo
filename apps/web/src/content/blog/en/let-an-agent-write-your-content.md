---
title: "Let an agent write your content"
description: "This template ships AGENTS.md and two Claude Code skills, so a coding agent can fetch the live authoring guide, write a post, and validate until clean — no onboarding."
pubDate: 2026-07-09
tags: ["agents", "content", "workflow"]
author: alex-martin
slug: let-an-agent-write-your-content
key: let-an-agent-write-your-content
locale: en
linksTo:
  - write-content-with-typed-blocks
  - review-content-with-studio-and-doctor
keywords:
  primary: llm agent content workflow
  secondary: [claude code skills, validated markdown]
---

Ask a coding agent to "add a blog post about X" in most repos and it will invent frontmatter, guess at components, and hand you something that looks right until it builds. This template ships the counter-measure: agent guidance is checked into the repo, and the content pipeline is built so that guessing fails loudly. This post was written through that pipeline.

:::key-takeaways{title="Key takeaways"}
- `contentbit agents` installed `AGENTS.md` plus two Claude Code skills — all committed
- Agents fetch block docs live from the CLI, so custom blocks need no re-teaching
- Validation exit codes are the feedback loop: agents fix diagnostics until 0
- The same contract humans use — brief, validate, doctor — is the agent's contract too
:::

## What ships in the repo

Running `npx contentbit agents --claude` in `apps/web/` produced three files, all versioned:

- **`AGENTS.md`** — compact instructions between `<!-- contentbit:start -->` markers, readable by any agent: Claude Code, Cursor, Codex, Copilot. Re-running the command refreshes only the fenced block; the rest of the file stays yours.
- **`.claude/skills/contentbit-author`** — the writing loop, picked up automatically by Claude Code.
- **`.claude/skills/contentbit-audit`** — the health-check loop, wrapping doctor.

The skills contain no block schemas. That's the design decision that keeps them from going stale: everything specific to this project is fetched at run time.

## The loop an agent runs

The [typed-blocks post](/blog/write-content-with-typed-blocks/) shows the human workflow; the agent's version is the same contract, executed mechanically:

1. **Read the conventions.** The `content:check` script in `package.json` holds the canonical glob and registry flags — the agent reuses them instead of assuming a layout.
2. **Fetch the live guide.** `contentbit instructions --audience llm` prints every registered block with props, body shape, and use-when guidance. When this template grew its `stat` block, no skill or prompt changed — the next agent to fetch the guide simply saw six blocks instead of five.
3. **Write, then validate until clean.** Diagnostics are built to be machine-actionable — one line of position and code, one line of message, often a hint:

   ```
   en/my-post.md:9:1 error CB_PROPS_INVALID
     callout: prop "type" Invalid option: expected one of "tip"|"note"|"warning"
   ```

   Exit 0 is done; exit 1 means fix and re-run. There is no "looks right"; there is only passing.

## Why validation beats prompting

You can ask an agent nicely to use only real block names, or you can make unregistered blocks a hard error. A prompt is a style guide the model may honor; a schema is a gate it cannot pass wrongly. The rule that a hallucinated `:::keytakeaways` fails the build — with a hint listing every block that exists — is worth more than a paragraph of instructions, because it fires every time, including the times nobody is reviewing.

## Auditing, not just writing

The second skill points at [doctor](/blog/review-content-with-studio-and-doctor/): `contentbit doctor --json` gives an agent the full ranked repair plan — validation, links, thin sections, SEO contract — as structured data. The workflow that wrote this post can also be pointed at the whole blog and asked what to fix first.

## FAQ

:::faq
::faq-item{question="Which agents does this work with?"}
Anything that reads `AGENTS.md` — Claude Code, Cursor, Codex, Copilot — and Claude Code additionally picks up the two skills. The underlying contract is just a CLI: any tool that can run commands and read exit codes can follow it.
::faq-item{question="Do the skills go stale when contentbit adds features?"}
Slower than you'd expect: skills fetch block docs and conventions live from the CLI, so project-level changes (new blocks, moved content) need nothing. When contentbit itself ships new workflow steps, re-run `contentbit agents` — it rewrites only its own fenced block and skill files.
::faq-item{question="Did an agent actually write this post?"}
Yes — through the loop it describes: brief first, guide fetched, validated until exit 0. The diagnostics quoted above are real output from this repo.
:::
