---
title: "Faites de ce template le vôtre"
description: "Les trois fichiers à modifier en premier, ce que le template génère pour vous, et comment le déployer — premier article de la série d'onboarding."
pubDate: 2026-07-08
tags: ["getting-started", "onboarding"]
author: jane-doe
slug: make-this-template-yours
locale: fr
# ship-a-pseo-section has no French version (locale fallback serves the EN
# original), so the link declares its target locale explicitly.
linksTo:
  - write-content-with-typed-blocks
  - { slug: ship-a-pseo-section, locale: en }
keywords:
  primary: template astro seo
  secondary: [déployer un blog astro, configuration du site]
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
