import { readdirSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { glossaryTerms } from "../data/glossary"
import { localePath } from "../i18n"
import { defaultLocale, locales, type Locale } from "../i18n/locales"
import { SITE } from "../site.config"

const blogDir = fileURLToPath(new URL("../content/blog", import.meta.url))

function blogSlugs(locale: Locale): Set<string> {
  let files: string[]
  try {
    files = readdirSync(`${blogDir}/${locale}`)
  } catch {
    return new Set()
  }
  return new Set(
    files
      .filter((file) => file.endsWith(".md") && !file.startsWith("_"))
      .map((file) => file.replace(/\.md$/, ""))
  )
}

/**
 * Absolute URLs of locale-fallback pages: non-default-locale URLs that serve
 * default-locale content because no translation exists. They are built for
 * readers but canonicalize to the original, so the sitemap must not list them.
 * Runs at config load (plain fs + data imports — astro:content is not
 * available in astro.config.ts).
 */
export function fallbackUrls(): Set<string> {
  const urls = new Set<string>()
  const defaultSlugs = blogSlugs(defaultLocale)
  for (const locale of locales) {
    if (locale === defaultLocale) continue
    const translated = blogSlugs(locale)
    for (const slug of defaultSlugs) {
      if (!translated.has(slug)) {
        urls.add(new URL(localePath(locale, `blog/${slug}`), SITE.url).href)
      }
    }
    for (const term of glossaryTerms) {
      if (!term.i18n[locale]) {
        urls.add(
          new URL(localePath(locale, `glossary/${term.slug}`), SITE.url).href
        )
      }
    }
  }
  return urls
}
