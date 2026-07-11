import { experimental_AstroContainer as AstroContainer } from "astro/container"
import { describe, expect, test } from "vitest"

import JsonLd from "./components/JsonLd.astro"
import Seo from "./components/Seo.astro"
import {
  article,
  breadcrumbList,
  faqPage,
  organization,
  person,
  webSite,
} from "./lib/json-ld"
import { buildLlmsTxt } from "./lib/llmstxt"
import { buildRobotsTxt } from "./lib/robots"
import { buildFeed } from "./lib/rss"
import { articleCard, siteCard } from "./og/template"

async function render(
  component: Parameters<AstroContainer["renderToString"]>[0],
  props: Record<string, unknown>
): Promise<string> {
  const container = await AstroContainer.create()
  return container.renderToString(component, { props })
}

describe("SEO head output", () => {
  test("renders canonical, hreflang, article, Open Graph and Twitter metadata", async () => {
    const html = await render(Seo, {
      title: "Guide",
      description: "A useful guide",
      siteName: "Speedrun",
      canonical: "https://example.com/guide/",
      image: "https://example.com/og/guide.png",
      type: "article",
      locale: "fr",
      alternates: [
        { hreflang: "en", href: "https://example.com/guide/" },
        { hreflang: "fr", href: "https://example.com/fr/guide/" },
      ],
      twitterHandle: "@speedrun",
      publishedTime: "2026-07-01T00:00:00.000Z",
    })

    expect(html).toContain("<title>Guide · Speedrun</title>")
    expect(html).toContain('rel="canonical" href="https://example.com/guide/"')
    expect(html).toContain('hreflang="fr" href="https://example.com/fr/guide/"')
    expect(html).toContain('property="og:locale" content="fr"')
    expect(html).toContain('property="article:published_time"')
    expect(html).toContain('name="twitter:card" content="summary_large_image"')
    expect(html).toContain('name="twitter:site" content="@speedrun"')
  })

  test("noindex suppresses the canonical and emits robots metadata", async () => {
    const html = await render(Seo, {
      title: "Hidden",
      description: "Not for indexing",
      siteName: "Speedrun",
      canonical: "https://example.com/hidden/",
      noindex: true,
    })

    expect(html).not.toContain('rel="canonical"')
    expect(html).toContain('name="robots" content="noindex"')
  })

  test("JSON-LD cannot break out of its script tag", async () => {
    const html = await render(JsonLd, {
      data: webSite({
        name: "</script><script>alert(1)</script>",
        url: "https://example.com",
      }),
    })

    expect(html).not.toContain("</script><script>")
    expect(html).toContain("\\u003c/script>")
  })
})

describe("structured data", () => {
  test("builds the supported schema types with stable defaults", () => {
    expect(
      webSite({ name: "Speedrun", url: "https://example.com" })
    ).toMatchObject({
      "@context": "https://schema.org",
      "@type": "WebSite",
    })
    expect(
      organization({ name: "Acme", url: "https://example.com" })
    ).toHaveProperty("@type", "Organization")
    expect(
      person({ name: "Ada", url: "https://example.com/ada" })
    ).toHaveProperty("@type", "Person")
    expect(
      article({
        headline: "Guide",
        description: "Description",
        url: "https://example.com/guide",
        datePublished: "2026-07-01",
        authorName: "Ada",
      })
    ).toMatchObject({ dateModified: "2026-07-01", author: { name: "Ada" } })
    expect(
      breadcrumbList([
        { name: "Home", url: "https://example.com" },
        { name: "Guide", url: "https://example.com/guide" },
      ]).itemListElement
    ).toMatchObject([{ position: 1 }, { position: 2 }])
    expect(
      faqPage([{ question: "Why?", answerHtml: "<p>Because.</p>" }]).mainEntity
    ).toMatchObject([
      { name: "Why?", acceptedAnswer: { text: "<p>Because.</p>" } },
    ])
  })
})

describe("crawler-facing text", () => {
  test("builds robots rules with explicit AI crawler groups and sitemap", () => {
    const output = buildRobotsTxt({
      sitemapUrl: "https://example.com/sitemap-index.xml",
      disallow: ["/private/"],
      aiCrawlers: ["GPTBot"],
    })
    expect(output).toContain("User-agent: *\nDisallow: /private/")
    expect(output).toContain("User-agent: GPTBot\nAllow: /")
    expect(output).toContain("Sitemap: https://example.com/sitemap-index.xml")
  })

  test("omits empty llms.txt sections", () => {
    const output = buildLlmsTxt({
      name: "Speedrun",
      description: "SEO template",
      sections: [
        { name: "Empty", links: [] },
        {
          name: "Guides",
          links: [
            {
              title: "Guide",
              url: "https://example.com/guide",
              description: "Start here",
            },
          ],
        },
      ],
    })
    expect(output).not.toContain("## Empty")
    expect(output).toContain("- [Guide](https://example.com/guide): Start here")
    expect(output.endsWith("\n")).toBe(true)
  })

  test("builds a localized RSS response with an atom self link", async () => {
    const response = await buildFeed({
      title: "Speedrun",
      description: "Updates",
      site: "https://example.com/fr/",
      language: "fr",
      feedUrl: "https://example.com/fr/rss.xml",
      items: [
        {
          title: "Guide",
          pubDate: new Date("2026-07-01T00:00:00Z"),
          link: "/fr/guide/",
        },
      ],
    })
    const xml = await response.text()
    expect(response.headers.get("content-type")).toContain("application/xml")
    expect(xml).toContain("<language>fr</language>")
    expect(xml).toContain('href="https://example.com/fr/rss.xml" rel="self"')
  })
})

describe("Open Graph templates", () => {
  test("normalizes the site URL and scales long article titles", () => {
    expect(
      siteCard({
        siteName: "Speedrun",
        tagline: "Ship fast",
        url: "https://example.com",
      })
    ).toMatchObject({
      props: {
        children: [expect.any(Object), { props: { children: "example.com" } }],
      },
    })

    const longTitle = "A".repeat(61)
    const card = articleCard({
      kicker: "Guide",
      title: longTitle,
      meta: "7 min",
      siteName: "Speedrun",
    })
    const body = (
      card.props.children as Array<{ props: { children: unknown } }>
    )[0]
    const title = (
      body.props.children as Array<{
        props: { style: Record<string, unknown> }
      }>
    )[1]
    expect(title.props.style.fontSize).toBe("56px")
  })
})
