import type { Locale } from "../i18n/locales";

export interface GlossaryContent {
  term: string;
  definition: string;
  /** Longer explanation; paragraphs separated by blank lines. */
  body: string;
}

export interface GlossaryTermData {
  slug: string;
  /** Slugs of related terms, used for internal linking. */
  related: string[];
  i18n: { en: GlossaryContent } & Partial<Record<Locale, GlossaryContent>>;
}

export const glossaryTerms: GlossaryTermData[] = [
  {
    slug: "programmatic-seo",
    related: ["crawl-budget", "canonical-url"],
    i18n: {
      en: {
        term: "Programmatic SEO",
        definition:
          "Generating large numbers of search-optimized pages from structured data and templates instead of writing each page by hand.",
        body: "Programmatic SEO turns a dataset into a page set. A template defines the layout and SEO plumbing once; each row of data becomes a URL targeting a specific long-tail query.\n\nThe craft is in the data quality and internal linking, not the template. Thin, near-duplicate pages get filtered out by search engines, so every generated page needs real, differentiated content.\n\nThis glossary is itself a programmatic section: every term page is generated from a typed TypeScript dataset at build time.",
      },
      fr: {
        term: "SEO programmatique",
        definition:
          "Générer un grand nombre de pages optimisées pour la recherche à partir de données structurées et de templates, au lieu d'écrire chaque page à la main.",
        body: "Le SEO programmatique transforme un dataset en un ensemble de pages. Un template définit la mise en page et la plomberie SEO une seule fois ; chaque ligne de données devient une URL ciblant une requête de longue traîne.\n\nLe savoir-faire réside dans la qualité des données et le maillage interne, pas dans le template. Les pages minces et quasi identiques sont filtrées par les moteurs de recherche.\n\nCe glossaire est lui-même une section programmatique : chaque page de terme est générée au build depuis un dataset TypeScript typé.",
      },
    },
  },
  {
    slug: "hreflang",
    related: ["canonical-url"],
    i18n: {
      en: {
        term: "hreflang",
        definition:
          "An HTML attribute that tells search engines which language and regional versions of a page exist, so users get the right one.",
        body: "hreflang annotations link every translation of a page to every other, forming a closed group. Each page must list itself plus all alternates, and the alternates must link back.\n\nAn x-default entry tells engines which version to serve when no language matches. Broken hreflang groups (missing return links, pointing at redirects) are silently ignored, which makes them a common invisible failure.\n\nIn this template, hreflang links are emitted only for translations that actually exist — fallback-rendered pages are excluded.",
      },
      fr: {
        term: "hreflang",
        definition:
          "Un attribut HTML qui indique aux moteurs de recherche quelles versions linguistiques et régionales d'une page existent.",
        body: "Les annotations hreflang relient chaque traduction d'une page à toutes les autres, formant un groupe fermé. Chaque page doit se lister elle-même plus toutes ses alternatives, et celles-ci doivent pointer en retour.\n\nUne entrée x-default indique la version à servir quand aucune langue ne correspond. Les groupes hreflang cassés sont ignorés silencieusement.\n\nDans ce template, les liens hreflang ne sont émis que pour les traductions qui existent réellement.",
      },
    },
  },
  {
    slug: "canonical-url",
    related: ["hreflang", "crawl-budget"],
    i18n: {
      en: {
        term: "Canonical URL",
        definition:
          "The single URL a search engine should treat as the authoritative version of a page when duplicates or near-duplicates exist.",
        body: "A rel=canonical link consolidates ranking signals onto one URL when the same content is reachable at several addresses — with and without trailing slash, with tracking parameters, or as an untranslated locale fallback.\n\nCanonicals are hints, not directives: engines can override them when signals disagree. Keeping internal links, sitemaps and canonicals consistent is what makes them stick.\n\nThis template sets a self-referencing canonical on every page, and points locale-fallback pages at the default-locale original.",
      },
      fr: {
        term: "URL canonique",
        definition:
          "L'URL unique qu'un moteur de recherche doit considérer comme la version de référence d'une page quand des doublons existent.",
        body: "Un lien rel=canonical consolide les signaux de positionnement sur une seule URL quand le même contenu est accessible à plusieurs adresses.\n\nLes canoniques sont des indications, pas des directives : les moteurs peuvent les ignorer si les signaux se contredisent. La cohérence entre liens internes, sitemaps et canoniques est ce qui les rend efficaces.\n\nCe template définit une canonique auto-référente sur chaque page, et fait pointer les pages de fallback de langue vers l'original.",
      },
    },
  },
  {
    slug: "og-image",
    related: ["programmatic-seo"],
    i18n: {
      en: {
        term: "OG image",
        definition:
          "The preview image shown when a page is shared on social platforms and chat apps, declared via the og:image meta tag.",
        body: "Open Graph images are the thumbnail of your page everywhere links unfurl: social feeds, Slack, iMessage, search features. Pages with specific, legible OG images get measurably more clicks than generic ones.\n\nAt programmatic scale, OG images must be generated, not designed one-by-one. This template renders them at build time with satori from typed templates — every blog post and glossary term gets its own card, with zero runtime cost.",
      },
    },
  },
  {
    slug: "llms-txt",
    related: ["crawl-budget"],
    i18n: {
      en: {
        term: "llms.txt",
        definition:
          "A proposed standard file at /llms.txt that gives large language models a curated, markdown-formatted map of a site's important content.",
        body: "Where robots.txt tells crawlers what they may fetch, llms.txt tells language models what is worth reading: a title, a summary, and organized lists of key URLs with one-line descriptions.\n\nAI assistants and search products increasingly use it to ground answers and citations. It costs one generated file and may win disproportionate visibility in AI surfaces.\n\nThis template generates llms.txt at build time from the same collections that feed the sitemap, so it never goes stale.",
      },
    },
  },
  {
    slug: "crawl-budget",
    related: ["programmatic-seo", "canonical-url"],
    i18n: {
      en: {
        term: "Crawl budget",
        definition:
          "The number of URLs a search engine will fetch from a site in a given period, determined by crawl capacity and perceived value.",
        body: "Every site gets a finite amount of crawler attention. Large programmatic sites can exhaust it on duplicate, thin or parameter-generated URLs, leaving real pages undiscovered.\n\nDefenses are structural: clean URL spaces, accurate sitemaps, consistent canonicals, and internal links that concentrate on pages that matter.\n\nBecause this template is fully static with an explicit sitemap and no parameterized routes, its crawl surface is exactly its page set.",
      },
      fr: {
        term: "Budget de crawl",
        definition:
          "Le nombre d'URLs qu'un moteur de recherche explorera sur un site pendant une période donnée.",
        body: "Chaque site reçoit une attention finie des crawlers. Les grands sites programmatiques peuvent l'épuiser sur des URLs dupliquées ou minces, laissant les vraies pages non découvertes.\n\nLes défenses sont structurelles : espaces d'URL propres, sitemaps exacts, canoniques cohérentes et maillage interne concentré sur les pages importantes.\n\nComme ce template est entièrement statique avec un sitemap explicite, sa surface de crawl correspond exactement à son ensemble de pages.",
      },
    },
  },
];
