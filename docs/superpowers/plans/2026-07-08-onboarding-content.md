# Onboarding Content Series Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the three generic sample posts with a three-part onboarding series that teaches the template while demonstrating its features (content-only change).

**Architecture:** Delete 5 old post files, create 5 new ones (3 en + 2 fr) whose bodies are given verbatim below. Everything downstream (OG images, RSS, llms.txt, tag pages, FAQPage JSON-LD) derives from frontmatter/collections automatically.

**Tech Stack:** Markdown + contentbit directive blocks (existing pipeline; no code changes).

**Spec:** `docs/superpowers/specs/2026-07-08-onboarding-content-design.md`

---

### Task 1: Branch and remove old posts

- [ ] **Step 1:** `git checkout -b feat/onboarding-content`
- [ ] **Step 2:** Delete the five old posts:

```bash
git rm apps/web/src/content/blog/en/what-is-programmatic-seo.md \
       apps/web/src/content/blog/en/og-images-that-get-clicks.md \
       apps/web/src/content/blog/en/internal-linking-at-scale.md \
       apps/web/src/content/blog/fr/what-is-programmatic-seo.md \
       apps/web/src/content/blog/fr/og-images-that-get-clicks.md
```

(No commit yet — the build would break with zero posts feeding `getStaticPaths`; commit together with Task 2.)

### Task 2: Write the five new posts

**Files:**
- Create: `apps/web/src/content/blog/en/make-this-template-yours.md`
- Create: `apps/web/src/content/blog/fr/make-this-template-yours.md`
- Create: `apps/web/src/content/blog/en/write-content-with-typed-blocks.md`
- Create: `apps/web/src/content/blog/fr/write-content-with-typed-blocks.md`
- Create: `apps/web/src/content/blog/en/ship-a-pseo-section.md`

- [ ] **Step 1:** `en/make-this-template-yours.md` — exact content:

````markdown
---
title: "Make this template yours"
description: "The three files to touch first, what the template ships for free, and how to deploy it — the first post in the onboarding series."
pubDate: 2026-07-08
tags: ["getting-started", "onboarding"]
author: jane-doe
---

This blog is the template's documentation: every post teaches a feature by using it. This one gets you from clone to deployed. The next covers [writing content with typed blocks](/blog/write-content-with-typed-blocks/), and the last one walks through [shipping a programmatic SEO section](/blog/ship-a-pseo-section/).

:::key-takeaways{title="Key takeaways"}
- Edit `src/site.config.ts` first — every canonical URL, feed, and OG image derives from it
- Locales live in `src/i18n/`; English is the default, French ships as the worked example
- robots.txt, llms.txt, sitemap, RSS, and OG images are generated — you never edit them
- The output is plain static files: deploy anywhere, no server, no adapter
:::

## Point it at your site

Everything site-wide lives in one object in `apps/web/src/site.config.ts`: the production URL, the site name, and the Twitter handle. Change those three values and the canonical URLs, hreflang alternates, RSS feeds, JSON-LD, and OG-image footers all follow.

:::callout{type="tip" title="Start here"}
`src/site.config.ts` is deliberately the only file where your identity is spelled out. If you find yourself typing your domain anywhere else, something is wrong.
:::

## Choose your locales

Routing is prefix-except-default: English pages live at `/about/`, French at `/fr/about/`. The locale list sits in `src/i18n/locales.ts`, and the UI strings are typed dictionaries in `src/i18n/en.ts` and `src/i18n/fr.ts` — the French dictionary's type is derived from the English one, so a missing key is a build error, not a silent English leak.

## What you get for free

Every build regenerates the SEO surface from your content:

- `robots.txt` — allows the major AI crawlers (GPTBot, ClaudeBot, PerplexityBot, and friends) through explicit per-bot groups, so your disallow rules for `*` never lock them out by accident
- `llms.txt` — a machine-readable site summary following llmstxt.org, listing every section and post
- `sitemap-index.xml` — with hreflang entries for both locales
- RSS — per locale, at `/rss.xml` and `/fr/rss.xml`
- OG images — one PNG per page, rendered at build time; more on that in the FAQ

## Build and deploy

```sh
pnpm install
pnpm build
```

The result is a `dist/` folder of static files. Netlify, Vercel, Cloudflare Pages, an S3 bucket, a VPS running nginx — anything that serves files works. There is no adapter and no runtime.

## FAQ

:::faq
::faq-item{question="Do I need a server?"}
No. The template is fully static: every page, feed, and image is generated at build time. Rebuild when content changes — that's the whole operational model.
::faq-item{question="Can I remove French, or add another locale?"}
Yes. The locale list lives in `src/i18n/locales.ts`. To remove French, delete `fr` from it, drop `src/i18n/fr.ts`, and delete the `src/pages/fr/` directory. To add a locale, do the reverse: the typed dictionary will tell you exactly which strings you owe it.
::faq-item{question="Where do the OG images come from?"}
They're rendered at build time by satori (in `packages/seo`), one card per page, from the page's own frontmatter. No headless browser, no external service — check your network tab: `/og/site.png` is a plain static file.
:::
````

- [ ] **Step 2:** `fr/make-this-template-yours.md` — exact content:

````markdown
---
title: "Faites de ce template le vôtre"
description: "Les trois fichiers à modifier en premier, ce que le template génère pour vous, et comment le déployer — premier article de la série d'onboarding."
pubDate: 2026-07-08
tags: ["getting-started", "onboarding"]
author: jane-doe
---

Ce blog sert de documentation au template : chaque article enseigne une fonctionnalité en l'utilisant. Celui-ci vous emmène du clone au déploiement. Le suivant couvre [la rédaction de contenu avec des blocs typés](/fr/blog/write-content-with-typed-blocks/), et le dernier montre [comment publier une section SEO programmatique](/fr/blog/ship-a-pseo-section/).

:::key-takeaways{title="À retenir"}
- Modifiez `src/site.config.ts` en premier — URLs canoniques, flux et images OG en dérivent tous
- Les locales vivent dans `src/i18n/` ; l'anglais est la langue par défaut, le français sert d'exemple
- robots.txt, llms.txt, sitemap, RSS et images OG sont générés — vous ne les éditez jamais
- La sortie est un dossier de fichiers statiques : déployez où vous voulez, sans serveur ni adaptateur
:::

## Pointez-le vers votre site

Tout ce qui est global vit dans un seul objet, dans `apps/web/src/site.config.ts` : l'URL de production, le nom du site et le compte Twitter. Changez ces trois valeurs et les URLs canoniques, les alternates hreflang, les flux RSS, le JSON-LD et les pieds de page des images OG suivent.

:::callout{type="tip" title="Commencez ici"}
`src/site.config.ts` est volontairement le seul fichier où votre identité est écrite en toutes lettres. Si vous tapez votre domaine ailleurs, quelque chose ne va pas.
:::

## Choisissez vos locales

Le routage est en préfixe-sauf-défaut : les pages anglaises vivent sous `/about/`, les françaises sous `/fr/about/`. La liste des locales se trouve dans `src/i18n/locales.ts`, et les chaînes d'interface sont des dictionnaires typés dans `src/i18n/en.ts` et `src/i18n/fr.ts` — le type du dictionnaire français dérive de l'anglais, donc une clé manquante est une erreur de build, pas de l'anglais qui fuit en silence.

## Ce que vous obtenez gratuitement

Chaque build régénère la surface SEO à partir de votre contenu :

- `robots.txt` — autorise les principaux crawlers IA (GPTBot, ClaudeBot, PerplexityBot et compagnie) via des groupes explicites par bot, pour que vos règles de blocage sur `*` ne les excluent jamais par accident
- `llms.txt` — un résumé du site lisible par les machines, au format llmstxt.org, listant chaque section et chaque article
- `sitemap-index.xml` — avec les entrées hreflang pour les deux locales
- RSS — par locale, sur `/rss.xml` et `/fr/rss.xml`
- Images OG — un PNG par page, rendu au build ; voir la FAQ

## Build et déploiement

```sh
pnpm install
pnpm build
```

Le résultat est un dossier `dist/` de fichiers statiques. Netlify, Vercel, Cloudflare Pages, un bucket S3, un VPS avec nginx — tout ce qui sert des fichiers convient. Pas d'adaptateur, pas de runtime.

## FAQ

:::faq
::faq-item{question="Ai-je besoin d'un serveur ?"}
Non. Le template est entièrement statique : chaque page, flux et image est générée au build. Reconstruisez quand le contenu change — c'est tout le modèle opérationnel.
::faq-item{question="Puis-je retirer le français, ou ajouter une autre locale ?"}
Oui. La liste des locales vit dans `src/i18n/locales.ts`. Pour retirer le français, supprimez `fr` de la liste, effacez `src/i18n/fr.ts` et le dossier `src/pages/fr/`. Pour ajouter une locale, faites l'inverse : le dictionnaire typé vous dira exactement quelles chaînes il vous manque.
::faq-item{question="D'où viennent les images OG ?"}
Elles sont rendues au build par satori (dans `packages/seo`), une carte par page, à partir du frontmatter de la page. Pas de navigateur headless, pas de service externe — regardez votre onglet réseau : `/og/site.png` est un simple fichier statique.
:::
````

- [ ] **Step 3:** `en/write-content-with-typed-blocks.md` — exact content:

````markdown
---
title: "Write content with typed blocks"
description: "How to add posts, use the four contentbit blocks, survive validation, and get translations and OG images for free — part two of the onboarding series."
pubDate: 2026-07-07
tags: ["content", "blocks"]
author: alex-martin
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
````

- [ ] **Step 4:** `fr/write-content-with-typed-blocks.md` — exact content:

````markdown
---
title: "Rédigez du contenu avec des blocs typés"
description: "Ajouter des articles, utiliser les quatre blocs contentbit, passer la validation, et obtenir traductions et images OG gratuitement — deuxième partie de la série d'onboarding."
pubDate: 2026-07-07
tags: ["content", "blocks"]
author: alex-martin
---

Les articles sont de simples fichiers Markdown — pas de MDX, pas d'imports, lisibles dans n'importe quel éditeur. Les éléments riches sont des blocs de directive [contentbit](https://contentbit.dev/) : typés, validés au build, et rendus par les composants Astro de `apps/web/blocks/`. Cet article utilise chaque bloc qu'il explique.

## Ajouter un article

Déposez un fichier dans `src/content/blog/fr/` (ou `en/` pour l'anglais). Le frontmatter est validé par le schéma de `src/content.config.ts` :

```markdown
---
title: "Mon article"
description: "Une ou deux phrases — elles alimentent les meta tags, le RSS et llms.txt."
pubDate: 2026-07-08
tags: ["content"]
author: jane-doe
---
```

`author` référence la collection authors — un fichier YAML par personne dans `src/content/authors/`, qui alimente la signature, la page auteur et le JSON-LD Article.

## Les quatre blocs

**Les callouts** portent un conseil, une note ou un avertissement qui appuie le texte sans l'interrompre :

:::callout{type="tip" title="Cette boîte est un callout"}
S'écrit `:::callout{type="tip" title="..."}` avec un corps en Markdown. Types : `tip`, `note`, `warning` — chacun a sa couleur d'accent.
:::

**Les citations** portent une phrase verbatim d'une personne réelle (ou, dans un template, plausiblement fictive) :

:::quote{author="Priya Nair" role="Content Lead"}
Un bloc citation doit sonner comme une phrase dite par quelqu'un. Si vous pouvez changer l'attribution sans que personne ne le remarque, c'est de la prose déguisée.
:::

**Les points à retenir** résument — et ici, ils résument les blocs eux-mêmes :

:::key-takeaways{title="Quel bloc, quand"}
- Callout : un aparté que le lecteur peut sauter sans perdre le fil
- Citation : une voix qui n'est pas la vôtre, attribuée
- À retenir : 2 à 6 puces qu'un lecteur pressé emporte
- FAQ : de vraies questions, et des données structurées FAQPage gratuites
:::

**La FAQ** clôt cet article plus bas — et elle fait double emploi, c'est le sujet de la section suivante.

## Des blocs typés, et un build qui veille

Chaque bloc est défini une seule fois dans `apps/web/blocks/registry.ts` — un schéma zod pour ses props et un modèle de contenu pour son corps. Deux consommateurs lisent ce registre : le moteur de rendu, et la CLI de validation.

```sh
pnpm content:check
```

Tapez `type="danger"` dans un callout et `content:check` échoue en nommant le fichier, la ligne et les valeurs attendues — et `pnpm build` aussi, car les pages valident strictement au rendu. Un bloc invalide casse le build, pas la lecture.

## Traductions et repli

Une traduction, c'est le même nom de fichier sous `fr/`. Si elle existe, l'URL française la sert et hreflang lie la paire. Sinon, l'URL française sert le contenu anglais avec une canonique pointant vers l'original — pas de 404, pas de contenu dupliqué. Le [troisième article de cette série](/fr/blog/ship-a-pseo-section/) n'est volontairement pas traduit : visitez son URL `/fr/blog/` pour voir le repli en direct.

## Images OG incluses

Chaque article reçoit une carte sociale sur `/og/blog/<locale>/<slug>.png`, rendue au build à partir de son titre et de ses tags. Le template traite les cartes comme des composants : props typées, versionnées dans git.

:::callout{type="warning" title="Polices pour satori"}
Satori ne prend en charge ni `woff2` ni les polices variables — livrez des fichiers `woff` à graisse fixe, comme les fichiers Inter que ce template charge depuis `@fontsource/inter`.
:::

## FAQ

:::faq
::faq-item{question="Puis-je utiliser MDX ?"}
Non — et c'est voulu. Les articles sont du Markdown pur plus des blocs typés : ils restent lisibles en texte brut, se valident au build, et ne glissent jamais de composants arbitraires dans le contenu.
::faq-item{question="Que se passe-t-il si un bloc est invalide ?"}
Le build échoue avec un diagnostic précis à la ligne, nommant le fichier, la prop et les valeurs autorisées. Le même contrôle tourne seul via `pnpm content:check`, donc la CI l'attrape avant tout déploiement.
::faq-item{question="Comment fonctionnent les brouillons ?"}
Mettez `draft: true` dans le frontmatter, ou préfixez le nom du fichier par `_`. Les deux excluent l'article du site construit, des flux et de la validation.
:::
````

- [ ] **Step 5:** `en/ship-a-pseo-section.md` — exact content:

````markdown
---
title: "Ship a programmatic SEO section"
description: "A worked example: how the glossary goes from a typed dataset to routes, internal links, sitemap entries, and OG images — part three of the onboarding series."
pubDate: 2026-07-06
tags: ["programmatic-seo", "internal-linking"]
author: jane-doe
---

The [glossary](/glossary/) is this template's programmatic SEO section: pages generated from a dataset instead of written one at a time. This post walks the whole path so you can replace it with your own data. (Reading this at a `/fr/blog/` URL? You're seeing locale fallback live — this post has no French translation, so the French route serves the English original with a canonical pointing home.)

:::key-takeaways{title="Key takeaways"}
- A pSEO section is a dataset, a loader, thin routes, and links — in that order
- Quality gates live in the loader: bad data fails the build, not the audit
- Internal links are properties of the data, not editorial afterthoughts
- Sitemap, llms.txt, and OG images pick up new sections automatically
:::

## Start from data worth publishing

Programmatic pages work when the dataset is genuinely useful and every generated page answers a query someone actually types. Thin pages don't get penalized — they get ignored: they never rank, and they burn crawl budget while not ranking.

:::quote{author="Tomás Rivera" role="SEO consultant"}
Volume is a multiplier, not a strategy. Ten pages worth citing beat ten thousand that exist to exist.
:::

## The dataset

The glossary source is a typed TypeScript array in `src/data/glossary.ts`: each term has a slug, a `related` list, and per-locale content (`en` required, `fr` optional). The types are the editorial guidelines — you can't save a term without the fields a good page needs.

## The loader

`src/content.config.ts` turns that array into a content collection with an inline loader, one entry per (locale, term) pair that actually has content.

:::callout{type="tip" title="Fail the build, not the reader"}
The loader validates every `related` slug against the dataset and throws on a dangling reference. A typo becomes a red build instead of a silently dropped link on every page that used it.
:::

## The routes

Route files under `src/pages/glossary/` (and `src/pages/fr/`) are deliberately thin: they enumerate entries in `getStaticPaths` and delegate rendering to shared page components in `src/components/pages/`. Adding a section means adding data and two thin route files — not new page logic.

## Internal linking from data

Every term page links back to the glossary index and sideways to its `related` terms; the index links to everything. Hub and spokes — a crawler reaches any page in two hops, and because links derive from the `related` arrays, an orphan page is a data bug the build catches, not an audit finding six months later.

## The plumbing you don't write

A new section shows up in the sitemap and hreflang alternates automatically, gets its own heading and link list in `llms.txt` (one edit in `src/pages/llms.txt.ts` declares the section), and every entry gets a build-time OG card at `/og/glossary/<locale>/<slug>.png`.

## Your turn

Swap the glossary for your dataset:

1. Model it as a typed array in `src/data/` — encode relationships (`related`, categories) in the data
2. Add a collection with an inline loader in `src/content.config.ts`, guards included
3. Copy the glossary's thin route files and point them at your collection
4. Add the section to `src/pages/llms.txt.ts`
5. Run `pnpm build` and read `dist/` — sitemap, hreflang, OG images should all be there
````

- [ ] **Step 6:** Commit:

```bash
git add apps/web/src/content/blog
git commit -m "feat(web): replace sample posts with onboarding series"
```

### Task 3: Verify

- [ ] **Step 1:** `pnpm turbo lint typecheck content:check build --ui stream` → green, **43 pages** (tags grew 5 → 6, ×2 locales).
- [ ] **Step 2:** Acceptance greps against `apps/web/dist`:

```bash
grep -o '"@type":"FAQPage"' apps/web/dist/blog/make-this-template-yours/index.html
grep -o '"@type":"FAQPage"' apps/web/dist/fr/blog/make-this-template-yours/index.html
grep -o '"@type":"FAQPage"' apps/web/dist/blog/write-content-with-typed-blocks/index.html
grep -o '"@type":"FAQPage"' apps/web/dist/fr/blog/write-content-with-typed-blocks/index.html
grep -o '<aside[^>]*' apps/web/dist/fr/blog/ship-a-pseo-section/index.html | head -1
grep -o '<link rel="canonical"[^>]*' apps/web/dist/fr/blog/ship-a-pseo-section/index.html   # → en URL
grep -rn "what-is-programmatic-seo\|og-images-that-get-clicks\|internal-linking-at-scale" apps/web/src README.md || echo clean
```

- [ ] **Step 3:** Blog index order en+fr: make-this-template-yours → write-content-with-typed-blocks → ship-a-pseo-section (grep slug order in `dist/blog/index.html` and `dist/fr/blog/index.html`).
- [ ] **Step 4:** Fact-check every path mentioned in the posts exists (`src/site.config.ts`, `src/i18n/locales.ts`, `src/i18n/en.ts`, `src/i18n/fr.ts`, `src/content/authors/`, `src/content.config.ts`, `src/data/glossary.ts`, `src/pages/llms.txt.ts`, `apps/web/blocks/registry.ts`, `src/components/pages/`, `src/pages/glossary/`). Verify claim "`/og/blog/<locale>/<slug>.png`" matches actual dist layout, and that internal post links (`/blog/write-content-with-typed-blocks/`, `/fr/blog/ship-a-pseo-section/`, `/glossary/`) resolve to built pages.
- [ ] **Step 5:** Check llms.txt and RSS picked up the new titles: `grep -i "make this template yours" apps/web/dist/llms.txt apps/web/dist/rss.xml`.
- [ ] **Step 6:** Visual spot-check via preview + Playwright: `/blog/make-this-template-yours/` (key-takeaways, tip callout, FAQ accordion) and `/fr/blog/write-content-with-typed-blocks/` (all four blocks in French).
- [ ] **Step 7:** Commit any fixes.

### Task 4: Finish

- [ ] **Step 1:** Full gate one more time if fixes were made.
- [ ] **Step 2:** Use superpowers:finishing-a-development-branch (merge/PR per user choice).
