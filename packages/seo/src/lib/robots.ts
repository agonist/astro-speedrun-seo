/** AI crawlers explicitly allowed so AI search engines can cite the site. */
export const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "CCBot",
] as const

export interface RobotsOptions {
  sitemapUrl: string
  disallow?: string[]
  aiCrawlers?: readonly string[]
}

/**
 * Per RFC 9309 a crawler obeys only its most-specific matching group, so the
 * `disallow` paths under `User-agent: *` do NOT apply to the AI-crawler groups.
 */
export function buildRobotsTxt(options: RobotsOptions): string {
  const { sitemapUrl, disallow = [], aiCrawlers = AI_CRAWLERS } = options

  const defaultBlock = [
    "User-agent: *",
    ...(disallow.length
      ? disallow.map((path) => `Disallow: ${path}`)
      : ["Disallow:"]),
  ].join("\n")

  const aiBlocks = aiCrawlers.map((bot) => `User-agent: ${bot}\nAllow: /`)

  return (
    [defaultBlock, ...aiBlocks].join("\n\n") + `\n\nSitemap: ${sitemapUrl}\n`
  )
}
