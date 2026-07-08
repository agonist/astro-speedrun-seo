---
title: "Des images OG qui font cliquer, générées au build"
description: "Pourquoi des cartes sociales par page battent une bannière générique, et comment satori rend leur génération gratuite."
pubDate: 2026-07-01
updatedDate: 2026-07-05
tags: ["og-images", "tooling"]
author: jane-doe
---

Quand un lien se déplie dans un fil ou une conversation, l'image fait l'essentiel du travail. Une bannière générique ne dit rien au lecteur ; une carte avec le vrai titre de la page lui donne une raison de cliquer.

## L'économie a changé

Les images par page exigeaient autrefois une ferme de navigateurs headless ou une API payante. Satori a changé la donne : il rend des templates typés directement en SVG, et resvg convertit le SVG en PNG — assez vite pour tourner à chaque build.

## Des templates typés

Ce template traite les cartes OG comme n'importe quel composant : props typées, versionnées dans git, prévisualisables en local.

## Une règle simple

Concevez pour la vignette de 300 pixels, pas pour le canevas de 1200. Si le titre n'est pas lisible dans un fil, la carte a échoué.

:::callout{type="warning" title="Attention aux polices"}
Satori ne supporte ni `woff2` ni les polices variables — livrez des fichiers `woff` à graisse fixe, comme les fichiers Inter que ce template charge depuis `@fontsource/inter`.
:::
