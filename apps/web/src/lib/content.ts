import type { Page } from "astro"
import { getCollection, type CollectionEntry } from "astro:content"
import { defaultLocale, locales, type Locale } from "../i18n/locales"
import { localePath } from "../i18n"

export const POSTS_PER_PAGE = 9

/**
 * Hand-built Page object for the blog index (page 1 lives at /blog/, not
 * /blog/page/1, to avoid colliding with post slugs).
 */
export function firstBlogPage(
  locale: Locale,
  posts: CollectionEntry<"blog">[]
): Page<CollectionEntry<"blog">> {
  const base = localePath(locale, "blog")
  const data = posts.slice(0, POSTS_PER_PAGE)
  const lastPage = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE))
  return {
    data,
    start: 0,
    end: data.length - 1,
    size: POSTS_PER_PAGE,
    total: posts.length,
    currentPage: 1,
    lastPage,
    url: {
      current: base,
      prev: undefined,
      next: lastPage > 1 ? `${base}page/2/` : undefined,
      first: undefined,
      last: lastPage > 1 ? `${base}page/${lastPage}/` : undefined,
    },
  }
}

/** Split a per-locale entry id like "en/my-post" into its parts. */
export function parseId(id: string): { locale: Locale; slug: string } {
  const [locale, ...rest] = id.split("/")
  // A post outside a known locale directory would silently mint bogus URLs.
  if (!locales.includes(locale as Locale)) {
    throw new Error(
      `Blog entry "${id}" is not under a known locale directory (${locales.join(", ")})`
    )
  }
  return { locale: locale as Locale, slug: rest.join("/") }
}

/** All non-draft blog entries, every locale. */
export async function publishedPosts(): Promise<CollectionEntry<"blog">[]> {
  return (await getCollection("blog")).filter((entry) => !entry.data.draft)
}

/**
 * Posts for a locale, newest first. Untranslated posts fall back to the
 * default-locale entry, so every locale sees the full post list.
 */
export async function getPosts(
  locale: Locale
): Promise<CollectionEntry<"blog">[]> {
  const all = await publishedPosts()
  const bySlug = new Map<string, CollectionEntry<"blog">>()
  for (const entry of all) {
    if (parseId(entry.id).locale === defaultLocale) {
      bySlug.set(parseId(entry.id).slug, entry)
    }
  }
  if (locale !== defaultLocale) {
    for (const entry of all) {
      if (parseId(entry.id).locale === locale) {
        bySlug.set(parseId(entry.id).slug, entry)
      }
    }
  }
  return Array.from(bySlug.values()).toSorted(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf()
  )
}

/** paginate() omits trailing slashes (trailingSlash "ignore"); site URLs always carry them. */
function withTrailingSlash(url: string | undefined): string | undefined {
  if (!url) return url
  return url.endsWith("/") ? url : `${url}/`
}

/**
 * Fix paginate()'s links for pages 2+: page 1 lives at /blog/ (built by
 * firstBlogPage), so links to the never-built /blog/page/1/ must be remapped,
 * and all URLs normalized to the site's trailing-slash form.
 */
export function fixPageOneUrls(
  locale: Locale,
  page: Page<CollectionEntry<"blog">>
): Page<CollectionEntry<"blog">> {
  const base = localePath(locale, "blog")
  return {
    ...page,
    url: {
      current: withTrailingSlash(page.url.current) ?? page.url.current,
      prev: page.currentPage === 2 ? base : withTrailingSlash(page.url.prev),
      next: withTrailingSlash(page.url.next),
      first: base,
      last: withTrailingSlash(page.url.last),
    },
  }
}

/** Locales in which a real (non-fallback) translation of a post exists. */
export async function getPostLocales(slug: string): Promise<Locale[]> {
  const all = await publishedPosts()
  return locales.filter((locale) =>
    all.some((entry) => entry.id === `${locale}/${slug}`)
  )
}

/** All tags used by a locale's posts (fallback included). */
export async function getTags(locale: Locale): Promise<Set<string>> {
  const posts = await getPosts(locale)
  return new Set(posts.flatMap((post) => post.data.tags))
}

/** Glossary entries for a locale, alphabetical, with default-locale fallback. */
export async function getGlossaryEntries(
  locale: Locale
): Promise<CollectionEntry<"glossary">[]> {
  const all = await getCollection("glossary")
  const bySlug = new Map<string, CollectionEntry<"glossary">>()
  for (const entry of all) {
    if (entry.data.locale === defaultLocale) bySlug.set(entry.data.slug, entry)
  }
  if (locale !== defaultLocale) {
    for (const entry of all) {
      if (entry.data.locale === locale) bySlug.set(entry.data.slug, entry)
    }
  }
  return Array.from(bySlug.values()).toSorted((a, b) =>
    a.data.term.localeCompare(b.data.term)
  )
}

/** Locales in which a real glossary translation exists. */
export async function getGlossaryLocales(slug: string): Promise<Locale[]> {
  const all = await getCollection("glossary")
  return locales.filter((locale) =>
    all.some(
      (entry) => entry.data.locale === locale && entry.data.slug === slug
    )
  )
}
