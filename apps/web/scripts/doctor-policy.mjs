export function isExpectedHostFinding(finding) {
  if (
    finding.source === "integrity" &&
    finding.severity === "warning" &&
    finding.code === "CB_H1_MISSING" &&
    finding.file.includes("/src/content/blog/")
  ) {
    // BlogPostPage.astro renders the one visible H1 from typed frontmatter.
    return true
  }

  if (
    finding.source === "integrity" &&
    finding.severity === "warning" &&
    finding.code === "CB_LOCALE_KEY_INCOMPLETE" &&
    finding.file.includes("/src/content/blog/en/") &&
    finding.message.endsWith("missing locale variant(s): fr")
  ) {
    // English-only posts are deliberately served on /fr/ through canonical fallback.
    return true
  }

  return (
    finding.source === "integrity" &&
    finding.severity === "warning" &&
    finding.code === "CB_INTERNAL_URL_UNRESOLVED" &&
    finding.file.endsWith("/src/content/blog/en/ship-a-pseo-section.md") &&
    finding.message.includes('Internal URL "/glossary/"')
  )
}
