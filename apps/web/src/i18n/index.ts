import { en } from "./en"
import { fr } from "./fr"
import { defaultLocale, type Locale } from "./locales"

export { defaultLocale, locales, type Locale } from "./locales"

const dictionaries: Record<Locale, Record<MessageKey, string>> = { en, fr }

export type Dictionary = typeof en
export type MessageKey = keyof Dictionary

export function useTranslations(locale: Locale) {
  return function t(key: MessageKey): string {
    return dictionaries[locale][key] ?? dictionaries[defaultLocale][key]
  }
}

/** Path of a locale's RSS feed: "/rss.xml" or "/<locale>/rss.xml". */
export function rssPath(locale: Locale): string {
  return locale === defaultLocale ? "/rss.xml" : `/${locale}/rss.xml`
}

/** Build a locale-aware path: localePath("fr", "blog/post") → "/fr/blog/post/". */
export function localePath(locale: Locale, path = ""): string {
  const clean = path.replace(/^\/+|\/+$/g, "")
  const prefix = locale === defaultLocale ? "" : `/${locale}`
  if (!clean) return `${prefix}/`
  return `${prefix}/${clean}/`
}

export interface AlternateLink {
  hreflang: string
  href: string
}

/**
 * hreflang alternates for a page. Only pass locales where a real translation
 * exists — fallback-rendered pages must not appear as alternates.
 * Adds x-default pointing at the default locale when available.
 */
export function getAlternates(
  path: string,
  availableLocales: readonly Locale[],
  siteUrl: string
): AlternateLink[] {
  const alternates: AlternateLink[] = availableLocales.map((locale) => ({
    hreflang: locale,
    href: new URL(localePath(locale, path), siteUrl).href,
  }))
  if (availableLocales.includes(defaultLocale)) {
    alternates.push({
      hreflang: "x-default",
      href: new URL(localePath(defaultLocale, path), siteUrl).href,
    })
  }
  return alternates
}
