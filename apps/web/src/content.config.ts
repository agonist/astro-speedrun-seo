import { defineCollection, reference } from "astro:content"
import { glob } from "astro/loaders"
import { z } from "astro/zod"
import { glossaryTerms } from "./data/glossary"
import { locales } from "./i18n/locales"

const blog = defineCollection({
  // generateId pins entry ids to the file path ("<locale>/<slug>"). Without
  // it the glob loader would use the frontmatter `slug` (the contentbit
  // link-graph identity) as the id, colliding EN/FR translations.
  loader: glob({
    pattern: "**/[^_]*.md",
    base: "./src/content/blog",
    generateId: ({ entry }) => entry.replace(/\.md$/, ""),
  }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    author: reference("authors"),
    draft: z.boolean().default(false),
    // contentbit link-graph fields — read by `contentbit links` / `doctor`.
    // `slug` must mirror the filename: Astro derives routes from the file id,
    // and a diverging frontmatter slug would make the link index lie.
    slug: z.string().optional(),
    // Stable identity shared by translations of the same page.
    key: z.string().optional(),
    locale: z.enum(locales).optional(),
    // A target is a slug, or `{ slug, locale }` for deliberate cross-locale
    // links (e.g. FR posts linking to an EN-only post served via fallback).
    linksTo: z
      .array(
        z.union([
          z.string(),
          z.object({ slug: z.string(), locale: z.enum(locales).optional() }),
        ])
      )
      .default([]),
    aliases: z.array(z.string()).default([]),
    keywords: z
      .object({
        primary: z.string().optional(),
        secondary: z.array(z.string()).default([]),
      })
      .optional(),
  }),
})

const authors = defineCollection({
  loader: glob({ pattern: "*.yaml", base: "./src/content/authors" }),
  schema: z.object({
    name: z.string(),
    role: z.string(),
    bio: z.object({ en: z.string(), fr: z.string().optional() }),
    socials: z
      .object({
        twitter: z.url().optional(),
        github: z.url().optional(),
        website: z.url().optional(),
      })
      .default({}),
  }),
})

/**
 * The pSEO example: entries come from a typed TS dataset, one entry per
 * (locale, term) pair that actually has content. Entry id: "<locale>/<slug>".
 */
const glossary = defineCollection({
  loader: () => {
    // Fail the build on dangling `related` slugs — a typo would otherwise
    // silently drop the internal link on every page that references it.
    const knownSlugs = new Set(glossaryTerms.map((term) => term.slug))
    for (const term of glossaryTerms) {
      for (const related of term.related) {
        if (!knownSlugs.has(related)) {
          throw new Error(
            `Glossary term "${term.slug}" references unknown related slug "${related}"`
          )
        }
      }
    }
    return glossaryTerms.flatMap((term) =>
      locales.flatMap((locale) => {
        const content = term.i18n[locale]
        if (!content) return []
        return [
          {
            id: `${locale}/${term.slug}`,
            slug: term.slug,
            locale,
            term: content.term,
            definition: content.definition,
            body: content.body,
            related: term.related,
          },
        ]
      })
    )
  },
  schema: z.object({
    slug: z.string(),
    locale: z.enum(locales),
    term: z.string(),
    definition: z.string(),
    body: z.string(),
    related: z.array(z.string()),
  }),
})

export const collections = { blog, authors, glossary }
