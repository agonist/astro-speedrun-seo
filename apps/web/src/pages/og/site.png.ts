import type { APIRoute } from "astro"
import { renderOgImage } from "@workspace/seo/og/render"
import { siteCard } from "@workspace/seo/og/template"
import { en } from "../../i18n/en"
import { SITE } from "../../site.config"

export const GET: APIRoute = () =>
  renderOgImage(
    siteCard({
      siteName: SITE.name,
      tagline: en["site.tagline"],
      url: SITE.url,
    })
  )
