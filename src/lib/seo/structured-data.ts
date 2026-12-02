import { SITE_DEFINITION, SITE_DESCRIPTION, SITE_NAME, absoluteUrl, supportEmail } from "./site";

/**
 * schema.org JSON-LD, as plain objects: pure, so a test can read them without
 * rendering a page. Only facts the site already states.
 */
export type JsonLd = Record<string, unknown>;

const ORG_ID = () => `${absoluteUrl("/")}#organization`;
const SITE_ID = () => `${absoluteUrl("/")}#website`;

export function organizationLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID(),
    name: SITE_NAME,
    url: absoluteUrl("/"),
    logo: { "@type": "ImageObject", url: absoluteUrl("/icons/favicon-192.png"), width: 192, height: 192 },
    description: SITE_DEFINITION,
    email: supportEmail(),
    areaServed: [{ "@type": "Country", name: "France" }],
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: supportEmail(),
        availableLanguage: ["fr", "en"],
        url: absoluteUrl("/contact"),
      },
    ],
  };
}

export function webSiteLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": SITE_ID(),
    url: absoluteUrl("/"),
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    inLanguage: ["fr-FR", "en"],
    publisher: { "@id": ORG_ID() },
  };
}

/** What is offered: a marketplace where carriers bid, not a carrier itself. */
export function serviceLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${absoluteUrl("/")}#service`,
    name: "Transport d'objets, de meubles et de déménagements par mise en relation",
    serviceType: "Mise en relation avec des transporteurs",
    description: SITE_DEFINITION,
    provider: { "@id": ORG_ID() },
    areaServed: [{ "@type": "Country", name: "France" }, { "@type": "Place", name: "Étranger" }],
    audience: { "@type": "Audience", audienceType: "Particuliers et professionnels qui doivent faire transporter des objets" },
    termsOfService: absoluteUrl("/terms"),
  };
}

export interface FaqEntry {
  question: string;
  answer: string;
}

/** The questions the home page already answers, so an assistant can quote them. */
export function faqPageLd(entries: readonly FaqEntry[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((entry) => ({
      "@type": "Question",
      name: entry.question,
      acceptedAnswer: { "@type": "Answer", text: entry.answer },
    })),
  };
}

export function breadcrumbLd(trail: readonly { name: string; path: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/**
 * JSON for a `<script>` body. `<` is escaped so a string containing
 * `</script>` cannot close the tag early.
 */
export const serializeLd = (data: JsonLd | JsonLd[]) =>
  JSON.stringify(data).replace(/</g, "\\u003c");

/** A guide: BlogPosting by the organisation (no invented person), with its image and word count. */
export function blogPostingLd(post: {
  headline: string;
  description: string;
  path: string;
  imagePath: string;
  publishedAt: string;
  updatedAt: string;
  words: number;
}): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.headline,
    description: post.description,
    url: absoluteUrl(post.path),
    mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(post.path) },
    image: absoluteUrl(post.imagePath),
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    inLanguage: "fr-FR",
    wordCount: post.words,
    author: { "@id": ORG_ID(), "@type": "Organization", name: SITE_NAME },
    publisher: { "@id": ORG_ID(), "@type": "Organization", name: SITE_NAME },
  };
}
