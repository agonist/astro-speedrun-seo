export const locales = ["en", "fr"] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = "en"

/** Open Graph og:locale values (language_TERRITORY per the OG spec). */
export const ogLocales: Record<Locale, string> = {
  en: "en_US",
  fr: "fr_FR",
}
