import type {
  Article,
  BreadcrumbList,
  FAQPage,
  Organization,
  Person,
  WebSite,
  WithContext,
} from "schema-dts"

const CONTEXT = "https://schema.org" as const

export function webSite(input: {
  name: string
  url: string
  description?: string
}): WithContext<WebSite> {
  const result: WithContext<WebSite> = {
    "@context": CONTEXT,
    "@type": "WebSite",
    name: input.name,
    url: input.url,
  }
  if (input.description) result.description = input.description
  return result
}

export function organization(input: {
  name: string
  url: string
  logo?: string
  sameAs?: string[]
}): WithContext<Organization> {
  const result: WithContext<Organization> = {
    "@context": CONTEXT,
    "@type": "Organization",
    name: input.name,
    url: input.url,
  }
  if (input.logo) result.logo = input.logo
  if (input.sameAs?.length) result.sameAs = input.sameAs
  return result
}

export function article(input: {
  headline: string
  description: string
  url: string
  datePublished: string
  dateModified?: string
  authorName: string
  authorUrl?: string
  image?: string
}): WithContext<Article> {
  const author: Person = {
    "@type": "Person",
    name: input.authorName,
  }
  if (input.authorUrl) author.url = input.authorUrl

  const result: WithContext<Article> = {
    "@context": CONTEXT,
    "@type": "Article",
    headline: input.headline,
    description: input.description,
    mainEntityOfPage: input.url,
    datePublished: input.datePublished,
    dateModified: input.dateModified ?? input.datePublished,
    author,
  }
  if (input.image) result.image = input.image
  return result
}

export function person(input: {
  name: string
  url: string
  description?: string
  sameAs?: string[]
}): WithContext<Person> {
  const result: WithContext<Person> = {
    "@context": CONTEXT,
    "@type": "Person",
    name: input.name,
    url: input.url,
  }
  if (input.description) result.description = input.description
  if (input.sameAs?.length) result.sameAs = input.sameAs
  return result
}

export function breadcrumbList(
  items: Array<{ name: string; url: string }>
): WithContext<BreadcrumbList> {
  return {
    "@context": CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  }
}

export function faqPage(
  items: Array<{ question: string; answerHtml: string }>
): WithContext<FAQPage> {
  return {
    "@context": CONTEXT,
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      // Google permits a limited HTML subset in Answer.text; we pass our own
      // rendered markdown (repo-authored content, same pipeline as the page).
      acceptedAnswer: { "@type": "Answer", text: item.answerHtml },
    })),
  }
}
