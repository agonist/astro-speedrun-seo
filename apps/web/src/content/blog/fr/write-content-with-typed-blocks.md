---
title: "Rédigez du contenu avec des blocs typés"
description: "Ajouter des articles, utiliser les quatre blocs contentbit, passer la validation, et obtenir traductions et images OG gratuitement — deuxième partie de la série d'onboarding."
pubDate: 2026-07-07
tags: ["content", "blocks"]
author: alex-martin
slug: write-content-with-typed-blocks
locale: fr
linksTo:
  - make-this-template-yours
  - { slug: ship-a-pseo-section, locale: en }
keywords:
  primary: blocs markdown typés
  secondary: [blocs contentbit, contenu markdown validé]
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
