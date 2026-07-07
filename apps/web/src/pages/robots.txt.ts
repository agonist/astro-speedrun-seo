import type { APIRoute } from "astro"
import { buildRobotsTxt } from "@workspace/seo/lib/robots"
import { SITE } from "../site.config"

export const GET: APIRoute = () =>
  new Response(
    buildRobotsTxt({
      sitemapUrl: new URL("/sitemap-index.xml", SITE.url).href,
    }),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } }
  )
