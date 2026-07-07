import type { en } from "./en";

export const fr: Record<keyof typeof en, string> = {
  "site.description":
    "Un template Astro avec tout le nécessaire pour le SEO programmatique : i18n, images OG, llms.txt, sitemaps, RSS et des primitives propres et réutilisables.",
  "site.tagline": "Lancez des sites SEO programmatiques à toute vitesse",

  "nav.home": "Accueil",
  "nav.languageSwitcher": "Langue",
  "nav.blog": "Blog",
  "nav.glossary": "Glossaire",
  "nav.about": "À propos",

  "footer.rights": "Tous droits réservés.",

  "home.hero.badge": "Starter open source",
  "home.hero.title": "Le SEO programmatique, sans la configuration",
  "home.hero.subtitle":
    "Landing, blog, auteurs, glossaire, i18n, images OG, llms.txt, sitemap et RSS — pré-câblés, typés et réutilisables.",
  "home.hero.cta": "Lire le blog",
  "home.hero.secondary": "Parcourir le glossaire",

  "home.features.title": "Tout ce qu'un crawler veut voir",
  "home.features.i18n.title": "Multilingue par défaut",
  "home.features.i18n.description":
    "URLs préfixées sauf langue par défaut, alternates hreflang et fallback de contenu, le tout typé.",
  "home.features.og.title": "Images OG générées au build",
  "home.features.og.description":
    "Des cartes sociales générées par Satori pour chaque page. Aucun service externe.",
  "home.features.files.title": "Fichiers SEO inclus",
  "home.features.files.description":
    "llms.txt, robots.txt, sitemap i18n et RSS par langue, prêts à l'emploi.",

  "home.blog.title": "Derniers articles",
  "home.blog.viewAll": "Voir tous les articles",

  "home.cta.title": "Démarrez votre prochain site SEO ici",
  "home.cta.subtitle":
    "Clonez le template, éditez un fichier de config, supprimez le contenu d'exemple et lancez-vous.",
  "home.cta.button": "Commencer",

  "blog.title": "Blog",
  "blog.description":
    "Guides et notes sur le SEO programmatique, l'internationalisation et l'ingénierie de contenu.",
  "blog.readingTime": "min de lecture",
  "blog.updated": "Mis à jour le",
  "blog.by": "Par",
  "blog.newer": "Articles plus récents",
  "blog.older": "Articles plus anciens",
  "blog.taggedWith": "Articles tagués",

  "authors.postsBy": "Articles de",

  "glossary.title": "Glossaire",
  "glossary.description":
    "Les termes du SEO programmatique, expliqués simplement. Cette section est l'exemple de route programmatique du template.",
  "glossary.related": "Termes liés",
  "glossary.back": "Tous les termes",

  "about.title": "À propos",
  "about.description": "Ce qu'est ce template et comment l'utiliser.",
  "about.p1":
    "Speedrun est un template de démarrage pour sites SEO programmatiques construit avec Astro. Il inclut une landing page, un blog avec auteurs, un glossaire généré depuis un dataset typé, et tous les fichiers destinés aux crawlers.",
  "about.p2":
    "Toutes les primitives SEO — balises meta, hreflang, JSON-LD, images OG, llms.txt, robots.txt, sitemap et RSS — vivent dans un package réutilisable : ajouter une section programmatique se résume à écrire un dataset et une route.",
  "about.p3":
    "Pour vous l'approprier : éditez src/site.config.ts, remplacez le contenu d'exemple dans src/content et src/data, et ajustez les dictionnaires dans src/i18n.",

  "notFound.title": "Page introuvable",
  "notFound.body": "La page que vous cherchez n'existe pas ou a été déplacée.",
  "notFound.home": "Retour à l'accueil",
};
