export interface LlmsLink {
  title: string;
  url: string;
  description?: string;
}

export interface LlmsSection {
  name: string;
  links: LlmsLink[];
}

export interface LlmsTxtOptions {
  name: string;
  description: string;
  details?: string;
  sections: LlmsSection[];
}

export function buildLlmsTxt(options: LlmsTxtOptions): string {
  const parts: string[] = [`# ${options.name}`, `> ${options.description}`];

  if (options.details) {
    parts.push(options.details);
  }

  for (const section of options.sections) {
    if (!section.links.length) continue;
    const lines = section.links.map((link) => {
      const desc = link.description ? `: ${link.description}` : "";
      return `- [${link.title}](${link.url})${desc}`;
    });
    parts.push(`## ${section.name}\n\n${lines.join("\n")}`);
  }

  return parts.join("\n\n") + "\n";
}
