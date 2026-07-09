import react from "@astrojs/react"
import sitemap from "@astrojs/sitemap"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "astro/config"
import { defaultLocale, locales } from "./src/i18n/locales"
import { fallbackUrls } from "./src/lib/fallback-urls"
import { SITE } from "./src/site.config"

// Locale-fallback pages are non-canonical duplicates: keep them out of the
// sitemap. In-page hreflang is the single source of alternates — the sitemap
// integration's `i18n` option would pair fallback URLs by path prefix and
// contradict the pages' own canonical/hreflang.
const excludedFromSitemap = fallbackUrls()

export default defineConfig({
  site: SITE.url,
  // Prefetch every internal link on hover — cheap on a fully static site.
  prefetch: { prefetchAll: true },
  i18n: {
    defaultLocale,
    locales: [...locales],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    react(),
    sitemap({
      filter: (page) => !excludedFromSitemap.has(page),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
})
